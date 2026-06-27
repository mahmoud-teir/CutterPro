/**
 * Cutting Workflow Engine
 * Orchestrates the full design → HPGL → plotter pipeline.
 */
import { HPGLGenerator } from '../core/hpgl/generator';
import { optimizeCutOrder, estimateCutTime, calculateTotalDistance, simplifyPath } from '../core/hpgl/optimizer';
import { connectionManager } from '../core/bluetooth/manager';
import type { CanvasObject, Point } from '../types/canvas';
import type { CutJob } from '../types/plotter';
import { generateId } from '../utils/math';

export interface CutSettings {
  speed: number;       // mm/s
  pressure: number;    // grams
  passes: number;
  bladeOffset: number; // mm
  overcut: number;     // mm — extra cut beyond close point
  optimize: boolean;   // path optimization
  simplify: boolean;   // path simplification
  simplifyTolerance: number;
}

export interface CutEstimate {
  totalCuts: number;
  cuttingDistance: number;  // mm
  travelDistance: number;   // mm
  estimatedTime: number;   // seconds
  hpglSize: number;        // bytes
  boundingBox: { width: number; height: number };
}

export const DEFAULT_CUT_SETTINGS: CutSettings = {
  speed: 200,
  pressure: 100,
  passes: 1,
  bladeOffset: 0.25,
  overcut: 0.5,
  optimize: true,
  simplify: false,
  simplifyTolerance: 0.5,
};

/**
 * Convert canvas objects to optimized cut paths.
 */
export function objectsToCutPaths(
  objects: CanvasObject[],
  settings: CutSettings
): { id: string; points: Point[]; closed: boolean }[] {
  const paths: { id: string; points: Point[]; closed: boolean }[] = [];

  for (const obj of objects) {
    if (!obj.visible || obj.locked) continue;

    const { transform: t, size: s } = obj;
    let pts: Point[] = [];
    let closed = false;

    switch (obj.type) {
      case 'rectangle':
        pts = [
          { x: t.x, y: t.y },
          { x: t.x + s.width, y: t.y },
          { x: t.x + s.width, y: t.y + s.height },
          { x: t.x, y: t.y + s.height },
          { x: t.x, y: t.y }, // close
        ];
        closed = true;
        break;

      case 'circle': {
        const cx = t.x + s.width / 2;
        const cy = t.y + s.height / 2;
        const r = Math.min(s.width, s.height) / 2;
        const segments = Math.max(36, Math.ceil(r * 2));
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * 2 * Math.PI;
          pts.push({
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
          });
        }
        closed = true;
        break;
      }

      case 'ellipse': {
        const ecx = t.x + s.width / 2;
        const ecy = t.y + s.height / 2;
        const rx = s.width / 2;
        const ry = s.height / 2;
        const segs = Math.max(36, Math.ceil(Math.max(rx, ry) * 2));
        for (let i = 0; i <= segs; i++) {
          const angle = (i / segs) * 2 * Math.PI;
          pts.push({
            x: ecx + rx * Math.cos(angle),
            y: ecy + ry * Math.sin(angle),
          });
        }
        closed = true;
        break;
      }

      case 'line':
        pts = [
          { x: t.x, y: t.y },
          { x: t.x + s.width, y: t.y + s.height },
        ];
        break;

      case 'path':
        if (obj.path) {
          let currentX = 0;
          let currentY = 0;
          for (const cmd of obj.path) {
            switch (cmd.type) {
              case 'M':
                currentX = cmd.points[0];
                currentY = cmd.points[1];
                pts.push({ x: currentX, y: currentY });
                break;
              case 'L':
                currentX = cmd.points[0];
                currentY = cmd.points[1];
                pts.push({ x: currentX, y: currentY });
                break;
              case 'Z':
                if (pts.length > 0) {
                  pts.push({ ...pts[0] });
                  closed = true;
                }
                break;
            }
          }
        }
        break;
    }

    if (pts.length >= 2) {
      // Apply simplification if enabled
      if (settings.simplify) {
        pts = simplifyPath(pts, settings.simplifyTolerance);
      }

      paths.push({ id: obj.id, points: pts, closed });
    }
  }

  // Optimize cut order
  if (settings.optimize) {
    return optimizeCutOrder(paths);
  }

  return paths;
}

/**
 * Generate cutting estimate without executing.
 */
export function estimateCut(
  objects: CanvasObject[],
  settings: CutSettings
): CutEstimate {
  const paths = objectsToCutPaths(objects, settings);

  const { cutting, travel } = calculateTotalDistance(paths);
  const time = estimateCutTime(paths, settings.speed) * settings.passes;

  // Generate HPGL to get byte size
  const generator = new HPGLGenerator();
  const hpgl = generator.generateFromPoints(
    paths.flatMap((p) => p.points),
    {
      speed: settings.speed,
      pressure: settings.pressure,
    }
  );

  // Calculate bounding box
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const path of paths) {
    for (const pt of path.points) {
      minX = Math.min(minX, pt.x);
      minY = Math.min(minY, pt.y);
      maxX = Math.max(maxX, pt.x);
      maxY = Math.max(maxY, pt.y);
    }
  }

  return {
    totalCuts: paths.reduce((sum, p) => sum + p.points.length - 1, 0),
    cuttingDistance: Math.round(cutting * 10) / 10,
    travelDistance: Math.round(travel * 10) / 10,
    estimatedTime: Math.round(time),
    hpglSize: hpgl.length,
    boundingBox: {
      width: maxX === -Infinity ? 0 : Math.round((maxX - minX) * 10) / 10,
      height: maxY === -Infinity ? 0 : Math.round((maxY - minY) * 10) / 10,
    },
  };
}

/**
 * Execute a cut job — generates HPGL and sends to plotter.
 */
export async function executeCut(
  objects: CanvasObject[],
  settings: CutSettings,
  onProgress?: (progress: number, status: string) => void
): Promise<CutJob> {
  const jobId = generateId();
  const startTime = Date.now();

  onProgress?.(0, 'Preparing cut paths...');

  // Convert to cut paths
  const paths = objectsToCutPaths(objects, settings);
  const totalPaths = paths.length;

  onProgress?.(5, 'Generating HPGL commands...');

  // Generate HPGL for each pass
  const generator = new HPGLGenerator();
  let fullHPGL = '';

  for (let pass = 0; pass < settings.passes; pass++) {
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i];
      const pathHPGL = generator.generateFromPoints(path.points, {
        speed: settings.speed,
        pressure: settings.pressure,
      });
      fullHPGL += pathHPGL;

      const pathProgress = ((pass * totalPaths + i + 1) / (settings.passes * totalPaths)) * 80 + 10;
      onProgress?.(pathProgress, `Pass ${pass + 1}/${settings.passes}: cutting path ${i + 1}/${totalPaths}`);
    }
  }

  // Add initialization and finalization
  const finalHPGL = `IN;SP1;VS${settings.speed};FS${settings.pressure};${fullHPGL}SP0;IN;`;

  onProgress?.(90, 'Sending to plotter...');

  // Send to plotter
  if (connectionManager.isConnected()) {
    await connectionManager.sendData(finalHPGL, (sent, total) => {
      const sendProgress = 90 + (sent / total) * 10;
      onProgress?.(sendProgress, `Transmitting: ${Math.round((sent / total) * 100)}%`);
    });
  }

  onProgress?.(100, 'Complete');

  const endTime = Date.now();

  return {
    id: jobId,
    name: `Cut Job ${new Date().toLocaleTimeString()}`,
    designId: 'current',
    status: 'completed' as const,
    progress: 100,
    totalCommands: finalHPGL.split(';').length,
    sentCommands: finalHPGL.split(';').length,
    createdAt: startTime,
    startedAt: startTime,
    completedAt: endTime,
    materialId: 'default',
    estimatedTime: Math.round((endTime - startTime) / 1000),
    settings: {
      speed: settings.speed,
      pressure: settings.pressure,
      bladeOffset: settings.bladeOffset,
      passes: settings.passes,
      overcut: 0,
      mirrorX: false,
      mirrorY: false,
      originX: 0,
      originY: 0,
    },
  };
}

/**
 * Format seconds to human-readable string.
 */
export function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

/**
 * Format bytes to human-readable string.
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}
