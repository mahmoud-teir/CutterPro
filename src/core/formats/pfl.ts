/**
 * PFL Profile Format Handler
 * Import/export CutterPro plotter profile files.
 */
import type { PFLFile } from '../../types/formats';
import type { CutSettings } from '../../types/plotter';

const PFL_FORMAT = 'cutterPro-pfl';
const PFL_VERSION = '1.0' as const;

/**
 * Create a PFL profile file.
 */
export function createPFL(
  name: string,
  material: { id: string; name: string; category: string },
  settings: CutSettings,
  plotter: {
    model: string;
    protocol: 'hpgl' | 'dmpl' | 'custom';
    baudRate: number;
    origin: 'bottom-left' | 'top-left' | 'center';
  },
  metadata?: { author?: string; notes?: string }
): PFLFile {
  const now = new Date().toISOString();

  return {
    format: PFL_FORMAT,
    version: PFL_VERSION,
    name,
    material,
    settings: {
      speed: settings.speed,
      pressure: settings.pressure,
      bladeOffset: settings.bladeOffset,
      passes: settings.passes,
      overcut: settings.overcut,
    },
    plotter,
    metadata: {
      author: metadata?.author ?? 'CutterPro',
      createdAt: now,
      updatedAt: now,
      notes: metadata?.notes ?? '',
    },
  };
}

/**
 * Serialize PFL to JSON string.
 */
export function exportPFL(pfl: PFLFile): string {
  return JSON.stringify(pfl, null, 2);
}

/**
 * Parse PFL JSON string.
 */
export function importPFL(json: string): PFLFile {
  const data = JSON.parse(json);

  if (data.format !== PFL_FORMAT) {
    throw new Error(`Invalid PFL format: expected "${PFL_FORMAT}", got "${data.format}"`);
  }

  return data as PFLFile;
}

/**
 * Extract CutSettings from PFL.
 */
export function pflToSettings(pfl: PFLFile): CutSettings {
  return {
    speed: pfl.settings.speed,
    pressure: pfl.settings.pressure,
    bladeOffset: pfl.settings.bladeOffset,
    passes: pfl.settings.passes,
    overcut: pfl.settings.overcut,
    mirrorX: false,
    mirrorY: false,
    originX: 0,
    originY: 0,
  };
}

/**
 * Validate PFL file structure.
 */
export function validatePFL(pfl: PFLFile): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!pfl.format || pfl.format !== PFL_FORMAT) errors.push('Invalid format identifier');
  if (!pfl.version) errors.push('Missing version');
  if (!pfl.name) errors.push('Missing profile name');
  if (!pfl.settings) errors.push('Missing settings');
  if (pfl.settings) {
    if (typeof pfl.settings.speed !== 'number') errors.push('Invalid speed');
    if (typeof pfl.settings.pressure !== 'number') errors.push('Invalid pressure');
    if (typeof pfl.settings.bladeOffset !== 'number') errors.push('Invalid blade offset');
  }
  if (!pfl.plotter) errors.push('Missing plotter info');

  return { valid: errors.length === 0, errors };
}
