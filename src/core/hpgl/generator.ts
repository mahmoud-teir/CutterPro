/**
 * HPGL/PLT Generator
 * Converts internal canvas objects to HPGL commands for vinyl cutting.
 */
import type { CanvasObject, PathCommand, Point } from '../../types/canvas';
import type { HPGLInstruction, PLTFile } from '../../types/formats';
import type { CutSettings } from '../../types/plotter';
import { mmToPlotterUnits, HPGL_UNITS_PER_MM } from './commands';

interface GeneratorOptions {
  cutSettings?: CutSettings;
  optimize?: boolean;
  bladeOffset?: number;
}

/**
 * Generate a complete PLT/HPGL string from canvas objects.
 */
export function generatePLT(
  objects: CanvasObject[],
  options: GeneratorOptions = {}
): string {
  const instructions: string[] = [];

  // Initialize plotter
  instructions.push('IN');

  // Select pen
  instructions.push('SP1');

  // Set speed and pressure if provided
  if (options.cutSettings) {
    instructions.push(`VS${options.cutSettings.speed}`);
    instructions.push(`FS${options.cutSettings.pressure}`);
  }

  // Convert each object to HPGL commands
  for (const obj of objects) {
    if (!obj.visible) continue;

    const commands = objectToHPGL(obj, options);
    instructions.push(...commands);
  }

  // End — pen up and return to origin
  instructions.push('PU0,0');
  instructions.push('SP0');

  return instructions.join(';') + ';';
}

/**
 * Convert a single canvas object to HPGL commands.
 */
function objectToHPGL(obj: CanvasObject, options: GeneratorOptions): string[] {
  const commands: string[] = [];
  const { transform, size } = obj;

  switch (obj.type) {
    case 'rectangle': {
      const x = mmToPlotterUnits(transform.x);
      const y = mmToPlotterUnits(transform.y);
      const w = mmToPlotterUnits(size.width * transform.scaleX);
      const h = mmToPlotterUnits(size.height * transform.scaleY);

      commands.push(`PU${x},${y}`);
      commands.push(`PD${x + w},${y}`);
      commands.push(`PD${x + w},${y + h}`);
      commands.push(`PD${x},${y + h}`);
      commands.push(`PD${x},${y}`);
      commands.push('PU');

      // Add overcut if configured
      if (options.cutSettings?.overcut) {
        const oc = mmToPlotterUnits(options.cutSettings.overcut);
        commands.push(`PD${x + oc},${y}`);
        commands.push('PU');
      }
      break;
    }

    case 'circle': {
      const cx = mmToPlotterUnits(transform.x + size.width / 2);
      const cy = mmToPlotterUnits(transform.y + size.height / 2);
      const r = mmToPlotterUnits(Math.min(size.width, size.height) / 2 * transform.scaleX);

      commands.push(`PU${cx},${cy}`);
      commands.push(`CI${r}`);
      break;
    }

    case 'ellipse': {
      // Approximate ellipse with polygon
      const cx = transform.x + (size.width * transform.scaleX) / 2;
      const cy = transform.y + (size.height * transform.scaleY) / 2;
      const rx = (size.width * transform.scaleX) / 2;
      const ry = (size.height * transform.scaleY) / 2;
      const segments = 72; // 5-degree increments

      for (let i = 0; i <= segments; i++) {
        const angle = (2 * Math.PI * i) / segments;
        const px = mmToPlotterUnits(cx + rx * Math.cos(angle));
        const py = mmToPlotterUnits(cy + ry * Math.sin(angle));

        if (i === 0) {
          commands.push(`PU${px},${py}`);
          commands.push(`PD`);
        } else {
          commands.push(`PA${px},${py}`);
        }
      }
      commands.push('PU');
      break;
    }

    case 'line': {
      const x1 = mmToPlotterUnits(transform.x);
      const y1 = mmToPlotterUnits(transform.y);
      const x2 = mmToPlotterUnits(transform.x + size.width * transform.scaleX);
      const y2 = mmToPlotterUnits(transform.y + size.height * transform.scaleY);

      commands.push(`PU${x1},${y1}`);
      commands.push(`PD${x2},${y2}`);
      commands.push('PU');
      break;
    }

    case 'path': {
      if (obj.path && obj.path.length > 0) {
        commands.push(...pathCommandsToHPGL(obj.path, transform.x, transform.y));
      }
      break;
    }

    case 'polygon':
    case 'star': {
      if (obj.path && obj.path.length > 0) {
        commands.push(...pathCommandsToHPGL(obj.path, transform.x, transform.y));
      }
      break;
    }

    case 'text': {
      // Text needs to be converted to paths first (outline)
      // This is a placeholder — real implementation needs font path extraction
      if (obj.path && obj.path.length > 0) {
        commands.push(...pathCommandsToHPGL(obj.path, transform.x, transform.y));
      }
      break;
    }
  }

  return commands;
}

/**
 * Convert SVG-style path commands to HPGL.
 */
function pathCommandsToHPGL(
  pathCmds: PathCommand[],
  offsetX: number,
  offsetY: number
): string[] {
  const commands: string[] = [];
  let firstPoint = true;

  for (const cmd of pathCmds) {
    switch (cmd.type) {
      case 'M': {
        const x = mmToPlotterUnits(cmd.points[0] + offsetX);
        const y = mmToPlotterUnits(cmd.points[1] + offsetY);
        commands.push(`PU${x},${y}`);
        firstPoint = false;
        break;
      }
      case 'L': {
        const x = mmToPlotterUnits(cmd.points[0] + offsetX);
        const y = mmToPlotterUnits(cmd.points[1] + offsetY);
        if (firstPoint) {
          commands.push(`PU${x},${y}`);
          firstPoint = false;
        } else {
          commands.push(`PD${x},${y}`);
        }
        break;
      }
      case 'C': {
        // Cubic bezier — approximate with line segments
        // Points: [cp1x, cp1y, cp2x, cp2y, endX, endY]
        const segments = 20;
        // We'd need the previous point for proper bezier interpolation
        // Simplified: just move to endpoint
        if (cmd.points.length >= 6) {
          const x = mmToPlotterUnits(cmd.points[4] + offsetX);
          const y = mmToPlotterUnits(cmd.points[5] + offsetY);
          commands.push(`PD${x},${y}`);
        }
        break;
      }
      case 'Z': {
        // Close path — pen up
        commands.push('PU');
        break;
      }
    }
  }

  if (commands.length > 0 && !commands[commands.length - 1].startsWith('PU')) {
    commands.push('PU');
  }

  return commands;
}

/**
 * Generate HPGL from a set of Point arrays (polylines).
 */
export function pointsToHPGL(
  polylines: Point[][],
  settings?: CutSettings
): string {
  const commands: string[] = ['IN', 'SP1'];

  if (settings) {
    commands.push(`VS${settings.speed}`);
    commands.push(`FS${settings.pressure}`);
  }

  for (const line of polylines) {
    if (line.length === 0) continue;

    // Move to first point
    const first = line[0];
    commands.push(`PU${mmToPlotterUnits(first.x)},${mmToPlotterUnits(first.y)}`);

    // Draw to remaining points
    for (let i = 1; i < line.length; i++) {
      commands.push(
        `PD${mmToPlotterUnits(line[i].x)},${mmToPlotterUnits(line[i].y)}`
      );
    }

    commands.push('PU');
  }

  commands.push('PU0,0', 'SP0');
  return commands.join(';') + ';';
}

/**
 * Backward compatibility class for HPGLGenerator
 */
export class HPGLGenerator {
  generateFromObjects(objects: CanvasObject[]): string {
    return generatePLT(objects);
  }

  generateFromPoints(points: Point[], settings?: { speed: number; pressure: number }): string {
    if (points.length === 0) return '';
    const commands: string[] = [];
    
    // Move to first point
    commands.push(`PU${mmToPlotterUnits(points[0].x)},${mmToPlotterUnits(points[0].y)}`);
    
    // Draw to remaining points
    for (let i = 1; i < points.length; i++) {
      commands.push(`PD${mmToPlotterUnits(points[i].x)},${mmToPlotterUnits(points[i].y)}`);
    }
    
    commands.push('PU');
    return commands.join(';') + ';';
  }
}
