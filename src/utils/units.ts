/**
 * Unit Conversion Utilities
 * Convert between mm, inches, pixels, and plotter units.
 */

/** Standard DPI for screen rendering */
const SCREEN_DPI = 96;

/** Plotter units per mm (HPGL standard) */
const PLOTTER_UNITS_PER_MM = 40;

/** mm per inch */
const MM_PER_INCH = 25.4;

export function mmToInches(mm: number): number {
  return mm / MM_PER_INCH;
}

export function inchesToMm(inches: number): number {
  return inches * MM_PER_INCH;
}

export function mmToPixels(mm: number, dpi: number = SCREEN_DPI): number {
  return (mm / MM_PER_INCH) * dpi;
}

export function pixelsToMm(pixels: number, dpi: number = SCREEN_DPI): number {
  return (pixels / dpi) * MM_PER_INCH;
}

export function mmToPlotterUnits(mm: number): number {
  return Math.round(mm * PLOTTER_UNITS_PER_MM);
}

export function plotterUnitsToMm(units: number): number {
  return units / PLOTTER_UNITS_PER_MM;
}

export function formatDimension(value: number, unit: 'mm' | 'in'): string {
  if (unit === 'in') {
    return `${mmToInches(value).toFixed(2)}"`;
  }
  return `${value.toFixed(1)}mm`;
}

export function formatCoordinate(x: number, y: number, unit: 'mm' | 'in'): string {
  if (unit === 'in') {
    return `${mmToInches(x).toFixed(2)}, ${mmToInches(y).toFixed(2)}"`;
  }
  return `${x.toFixed(1)}, ${y.toFixed(1)}mm`;
}
