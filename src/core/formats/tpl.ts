/**
 * TPL Template Format Handler
 * Import/export CutterPro template files.
 */
import type { TPLFile } from '../../types/formats';
import type { CanvasObject, Layer } from '../../types/canvas';

const TPL_FORMAT = 'cutterPro-tpl';
const TPL_VERSION = '1.0' as const;

/**
 * Create a TPL file from canvas state.
 */
export function createTPL(
  name: string,
  category: string,
  canvas: { width: number; height: number; unit: 'mm' | 'in' },
  layers: Layer[],
  objects: Record<string, CanvasObject>,
  metadata?: { author?: string; description?: string; tags?: string[] }
): TPLFile {
  const now = new Date().toISOString();

  return {
    format: TPL_FORMAT,
    version: TPL_VERSION,
    name,
    category,
    tags: metadata?.tags ?? [],
    canvas,
    layers: layers.map((l) => ({
      id: l.id,
      name: l.name,
      color: l.color,
      visible: l.visible,
      locked: l.locked,
    })),
    objects: Object.values(objects).map((obj) => ({
      id: obj.id,
      type: obj.type,
      layerId: layers.find((l) => l.objects.includes(obj.id))?.id ?? layers[0]?.id ?? 'default',
      transform: { ...obj.transform },
      size: { ...obj.size },
      style: {
        fill: obj.style.fill,
        stroke: obj.style.stroke,
        strokeWidth: obj.style.strokeWidth,
      },
      path: obj.path,
      text: obj.text
        ? {
            content: obj.text.content,
            fontFamily: obj.text.fontFamily,
            fontSize: obj.text.fontSize,
          }
        : undefined,
    })),
    metadata: {
      author: metadata?.author ?? 'CutterPro',
      createdAt: now,
      updatedAt: now,
      description: metadata?.description ?? '',
    },
  };
}

/**
 * Serialize TPL to JSON string.
 */
export function exportTPL(tpl: TPLFile): string {
  return JSON.stringify(tpl, null, 2);
}

/**
 * Parse TPL JSON string.
 */
export function importTPL(json: string): TPLFile {
  const data = JSON.parse(json);

  if (data.format !== TPL_FORMAT) {
    throw new Error(`Invalid TPL format: expected "${TPL_FORMAT}", got "${data.format}"`);
  }

  return data as TPLFile;
}

/**
 * Validate TPL file structure.
 */
export function validateTPL(tpl: TPLFile): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!tpl.format || tpl.format !== TPL_FORMAT) errors.push('Invalid format identifier');
  if (!tpl.version) errors.push('Missing version');
  if (!tpl.name) errors.push('Missing template name');
  if (!tpl.canvas?.width || !tpl.canvas?.height) errors.push('Invalid canvas dimensions');
  if (!Array.isArray(tpl.layers)) errors.push('Missing layers array');
  if (!Array.isArray(tpl.objects)) errors.push('Missing objects array');

  return { valid: errors.length === 0, errors };
}
