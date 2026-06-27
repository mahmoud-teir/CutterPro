/**
 * HPGL Command Definitions
 * Constants and utilities for HP Graphics Language commands.
 */

/** HPGL plotter units per mm (standard resolution) */
export const HPGL_UNITS_PER_MM = 40; // 0.025mm per unit

/** HPGL plotter units per inch */
export const HPGL_UNITS_PER_INCH = 1016;

/**
 * Convert mm to HPGL plotter units.
 */
export function mmToPlotterUnits(mm: number): number {
  return Math.round(mm * HPGL_UNITS_PER_MM);
}

/**
 * Convert HPGL plotter units to mm.
 */
export function plotterUnitsToMm(units: number): number {
  return units / HPGL_UNITS_PER_MM;
}

/**
 * Convert inches to HPGL plotter units.
 */
export function inchesToPlotterUnits(inches: number): number {
  return Math.round(inches * HPGL_UNITS_PER_INCH);
}

/**
 * Convert HPGL plotter units to inches.
 */
export function plotterUnitsToInches(units: number): number {
  return units / HPGL_UNITS_PER_INCH;
}

/**
 * HPGL command descriptions for UI display.
 */
export const HPGL_COMMAND_INFO: Record<string, { name: string; description: string }> = {
  IN: { name: 'Initialize', description: 'Resets the plotter to default state' },
  SP: { name: 'Select Pen', description: 'Selects the active pen/blade' },
  PU: { name: 'Pen Up', description: 'Raises the blade (moves without cutting)' },
  PD: { name: 'Pen Down', description: 'Lowers the blade (starts cutting)' },
  PA: { name: 'Plot Absolute', description: 'Moves to absolute coordinates' },
  PR: { name: 'Plot Relative', description: 'Moves relative to current position' },
  AA: { name: 'Arc Absolute', description: 'Draws arc to absolute center point' },
  AR: { name: 'Arc Relative', description: 'Draws arc relative to current position' },
  CI: { name: 'Circle', description: 'Draws a circle with given radius' },
  VS: { name: 'Velocity Select', description: 'Sets cutting speed' },
  FS: { name: 'Force Select', description: 'Sets blade pressure/force' },
};
