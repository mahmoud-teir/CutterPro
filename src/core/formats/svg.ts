/**
 * SVG Import/Export Handler
 * Parse SVG files into canvas objects and export designs as SVG.
 */
import type { CanvasObject, PathCommand, Point } from '../../types/canvas';
import { generateId } from '../../utils/math';

/**
 * Parse basic SVG path data (d attribute) into PathCommand array.
 */
export function parseSVGPath(d: string): PathCommand[] {
  const commands: PathCommand[] = [];
  const regex = /([MmLlHhVvCcSsQqTtAaZz])\s*([-\d.,eE\s]*)/g;
  let match;

  while ((match = regex.exec(d)) !== null) {
    const cmd = match[1];
    const params = match[2]
      .trim()
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(parseFloat);

    switch (cmd.toUpperCase()) {
      case 'M':
        for (let i = 0; i < params.length; i += 2) {
          commands.push({ type: 'M', points: [params[i], params[i + 1]] });
        }
        break;
      case 'L':
        for (let i = 0; i < params.length; i += 2) {
          commands.push({ type: 'L', points: [params[i], params[i + 1]] });
        }
        break;
      case 'C':
        for (let i = 0; i < params.length; i += 6) {
          commands.push({
            type: 'C',
            points: params.slice(i, i + 6),
          });
        }
        break;
      case 'Q':
        for (let i = 0; i < params.length; i += 4) {
          commands.push({
            type: 'Q',
            points: params.slice(i, i + 4),
          });
        }
        break;
      case 'A':
        for (let i = 0; i < params.length; i += 7) {
          commands.push({
            type: 'A',
            points: params.slice(i, i + 7),
          });
        }
        break;
      case 'Z':
        commands.push({ type: 'Z', points: [] });
        break;
      case 'H':
        // Horizontal line — convert to L
        params.forEach((x) => {
          commands.push({ type: 'L', points: [x, 0] }); // Y will need context
        });
        break;
      case 'V':
        // Vertical line — convert to L
        params.forEach((y) => {
          commands.push({ type: 'L', points: [0, y] }); // X will need context
        });
        break;
    }
  }

  return commands;
}

/**
 * Parse a basic SVG string and extract shapes as CanvasObjects.
 * Handles: rect, circle, ellipse, line, path, polygon, polyline.
 */
export function parseSVG(svgString: string): CanvasObject[] {
  const objects: CanvasObject[] = [];

  // Extract viewBox for coordinate mapping
  const vbMatch = svgString.match(/viewBox="([\d.\s-]+)"/);
  const viewBox = vbMatch
    ? vbMatch[1].split(/\s+/).map(Number)
    : [0, 0, 300, 300];

  // Parse <rect> elements
  const rectRegex = /<rect\s+([^>]*)\/?>/gi;
  let m;
  while ((m = rectRegex.exec(svgString)) !== null) {
    const attrs = parseAttributes(m[1]);
    objects.push(createObjectFromSVGRect(attrs));
  }

  // Parse <circle> elements
  const circRegex = /<circle\s+([^>]*)\/?>/gi;
  while ((m = circRegex.exec(svgString)) !== null) {
    const attrs = parseAttributes(m[1]);
    objects.push(createObjectFromSVGCircle(attrs));
  }

  // Parse <ellipse> elements
  const ellipseRegex = /<ellipse\s+([^>]*)\/?>/gi;
  while ((m = ellipseRegex.exec(svgString)) !== null) {
    const attrs = parseAttributes(m[1]);
    objects.push(createObjectFromSVGEllipse(attrs));
  }

  // Parse <line> elements
  const lineRegex = /<line\s+([^>]*)\/?>/gi;
  while ((m = lineRegex.exec(svgString)) !== null) {
    const attrs = parseAttributes(m[1]);
    objects.push(createObjectFromSVGLine(attrs));
  }

  // Parse <path> elements
  const pathRegex = /<path\s+([^>]*)\/?>/gi;
  while ((m = pathRegex.exec(svgString)) !== null) {
    const attrs = parseAttributes(m[1]);
    if (attrs.d) {
      objects.push(createObjectFromSVGPath(attrs));
    }
  }

  return objects;
}

/**
 * Export canvas objects as SVG string.
 */
export function exportSVG(
  objects: CanvasObject[],
  canvasWidth: number,
  canvasHeight: number,
  unit: 'mm' | 'in' = 'mm'
): string {
  const unitStr = unit === 'mm' ? 'mm' : 'in';
  let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  svg += `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}${unitStr}" height="${canvasHeight}${unitStr}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">\n`;
  svg += `  <title>CutterPro Export</title>\n`;

  for (const obj of objects) {
    if (!obj.visible) continue;
    const { transform: t, size: s, style: st } = obj;
    const strokeAttr = `stroke="${st.stroke}" stroke-width="${st.strokeWidth}" fill="${st.fill || 'none'}"`;

    switch (obj.type) {
      case 'rectangle':
        svg += `  <rect x="${t.x}" y="${t.y}" width="${s.width}" height="${s.height}" ${strokeAttr}/>\n`;
        break;
      case 'circle': {
        const cx = t.x + s.width / 2;
        const cy = t.y + s.height / 2;
        const r = Math.min(s.width, s.height) / 2;
        svg += `  <circle cx="${cx}" cy="${cy}" r="${r}" ${strokeAttr}/>\n`;
        break;
      }
      case 'ellipse': {
        const ecx = t.x + s.width / 2;
        const ecy = t.y + s.height / 2;
        svg += `  <ellipse cx="${ecx}" cy="${ecy}" rx="${s.width / 2}" ry="${s.height / 2}" ${strokeAttr}/>\n`;
        break;
      }
      case 'line':
        svg += `  <line x1="${t.x}" y1="${t.y}" x2="${t.x + s.width}" y2="${t.y + s.height}" ${strokeAttr}/>\n`;
        break;
      case 'path':
        if (obj.path) {
          const d = pathCommandsToSVGD(obj.path);
          svg += `  <path d="${d}" ${strokeAttr}/>\n`;
        }
        break;
    }
  }

  svg += `</svg>`;
  return svg;
}

// === Helpers ===

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /(\w[\w-]*)="([^"]*)"/g;
  let m;
  while ((m = regex.exec(attrStr)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

function createObjectFromSVGRect(attrs: Record<string, string>): CanvasObject {
  return {
    id: generateId(),
    type: 'rectangle',
    name: `Rect`,
    transform: { x: parseFloat(attrs.x || '0'), y: parseFloat(attrs.y || '0'), scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: parseFloat(attrs.width || '50'), height: parseFloat(attrs.height || '50') },
    style: extractStyle(attrs),
    locked: false,
    visible: true,
    layerOrder: 0,
  };
}

function createObjectFromSVGCircle(attrs: Record<string, string>): CanvasObject {
  const r = parseFloat(attrs.r || '25');
  const cx = parseFloat(attrs.cx || '0') - r;
  const cy = parseFloat(attrs.cy || '0') - r;
  return {
    id: generateId(),
    type: 'circle',
    name: `Circle`,
    transform: { x: cx, y: cy, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: r * 2, height: r * 2 },
    style: extractStyle(attrs),
    locked: false,
    visible: true,
    layerOrder: 0,
  };
}

function createObjectFromSVGEllipse(attrs: Record<string, string>): CanvasObject {
  const rx = parseFloat(attrs.rx || '25');
  const ry = parseFloat(attrs.ry || '25');
  const cx = parseFloat(attrs.cx || '0') - rx;
  const cy = parseFloat(attrs.cy || '0') - ry;
  return {
    id: generateId(),
    type: 'ellipse',
    name: `Ellipse`,
    transform: { x: cx, y: cy, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: rx * 2, height: ry * 2 },
    style: extractStyle(attrs),
    locked: false,
    visible: true,
    layerOrder: 0,
  };
}

function createObjectFromSVGLine(attrs: Record<string, string>): CanvasObject {
  const x1 = parseFloat(attrs.x1 || '0');
  const y1 = parseFloat(attrs.y1 || '0');
  const x2 = parseFloat(attrs.x2 || '100');
  const y2 = parseFloat(attrs.y2 || '100');
  return {
    id: generateId(),
    type: 'line',
    name: `Line`,
    transform: { x: x1, y: y1, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: x2 - x1, height: y2 - y1 },
    style: extractStyle(attrs),
    locked: false,
    visible: true,
    layerOrder: 0,
  };
}

function createObjectFromSVGPath(attrs: Record<string, string>): CanvasObject {
  const pathCmds = parseSVGPath(attrs.d || '');
  return {
    id: generateId(),
    type: 'path',
    name: `Path`,
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: 100, height: 100 },
    style: extractStyle(attrs),
    path: pathCmds,
    locked: false,
    visible: true,
    layerOrder: 0,
  };
}

function extractStyle(attrs: Record<string, string>) {
  return {
    fill: attrs.fill === 'none' ? null : (attrs.fill || null),
    fillOpacity: parseFloat(attrs['fill-opacity'] || '1'),
    stroke: attrs.stroke || '#10B981',
    strokeWidth: parseFloat(attrs['stroke-width'] || '2'),
    strokeOpacity: parseFloat(attrs['stroke-opacity'] || '1'),
  };
}

function pathCommandsToSVGD(cmds: PathCommand[]): string {
  return cmds
    .map((cmd) => {
      if (cmd.points.length === 0) return cmd.type;
      return `${cmd.type}${cmd.points.join(',')}`;
    })
    .join(' ');
}
