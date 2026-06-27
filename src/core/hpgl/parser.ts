/**
 * HPGL/PLT Parser
 * Parses PLT (HPGL) files into internal path representation.
 */
import type { HPGLInstruction, PLTFile } from '../../types/formats';
import type { Point, PathCommand, CanvasObject } from '../../types/canvas';
import { plotterUnitsToMm, HPGL_UNITS_PER_MM } from './commands';

/**
 * Parse a raw PLT/HPGL string into a structured PLTFile.
 */
export function parsePLT(raw: string): PLTFile {
  const instructions = parseInstructions(raw);
  const bounds = calculateBounds(instructions);

  return {
    version: '1.0',
    instructions,
    bounds,
    metadata: {
      width: plotterUnitsToMm(bounds.maxX - bounds.minX),
      height: plotterUnitsToMm(bounds.maxY - bounds.minY),
      units: HPGL_UNITS_PER_MM,
    },
  };
}

/**
 * Parse raw HPGL text into individual instructions.
 */
function parseInstructions(raw: string): HPGLInstruction[] {
  const instructions: HPGLInstruction[] = [];

  // Normalize: remove carriage returns, trim whitespace
  const cleaned = raw.replace(/\r/g, '').trim();

  // Split by semicolons (HPGL command terminator)
  const parts = cleaned.split(';').filter((p) => p.trim().length > 0);

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.length < 2) continue;

    // Extract 2-letter command code
    const command = trimmed.substring(0, 2).toUpperCase();
    const paramStr = trimmed.substring(2).trim();

    // Parse parameters (comma or space separated numbers)
    const params: number[] = [];
    if (paramStr.length > 0) {
      const numbers = paramStr.split(/[\s,]+/).filter((n) => n.length > 0);
      for (const num of numbers) {
        const parsed = parseFloat(num);
        if (!isNaN(parsed)) {
          params.push(parsed);
        }
      }
    }

    instructions.push({ command: command as any, params });
  }

  return instructions;
}

/**
 * Calculate the bounding box of all coordinates in the instructions.
 */
function calculateBounds(instructions: HPGLInstruction[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let currentX = 0;
  let currentY = 0;

  for (const inst of instructions) {
    switch (inst.command) {
      case 'PA':
      case 'PU':
      case 'PD': {
        // Process coordinate pairs
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
            minX = Math.min(minX, currentX);
            minY = Math.min(minY, currentY);
            maxX = Math.max(maxX, currentX);
            maxY = Math.max(maxY, currentY);
          }
        }
        break;
      }
      case 'PR': {
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX += inst.params[i];
            currentY += inst.params[i + 1];
            minX = Math.min(minX, currentX);
            minY = Math.min(minY, currentY);
            maxX = Math.max(maxX, currentX);
            maxY = Math.max(maxY, currentY);
          }
        }
        break;
      }
      case 'CI': {
        if (inst.params.length >= 1) {
          const r = inst.params[0];
          minX = Math.min(minX, currentX - r);
          minY = Math.min(minY, currentY - r);
          maxX = Math.max(maxX, currentX + r);
          maxY = Math.max(maxY, currentY + r);
        }
        break;
      }
    }
  }

  // Handle case with no coordinates
  if (minX === Infinity) {
    minX = minY = maxX = maxY = 0;
  }

  return { minX, minY, maxX, maxY };
}

/**
 * Convert PLT instructions into canvas path commands for rendering.
 */
export function pltToCanvasPaths(plt: PLTFile): PathCommand[][] {
  const paths: PathCommand[][] = [];
  let currentPath: PathCommand[] = [];
  let penDown = false;
  let currentX = 0;
  let currentY = 0;

  const offsetX = -plt.bounds.minX;
  const offsetY = -plt.bounds.minY;

  for (const inst of plt.instructions) {
    switch (inst.command) {
      case 'IN':
        // Reset
        currentX = 0;
        currentY = 0;
        penDown = false;
        break;

      case 'PU': {
        // Pen up — end current path, move without cutting
        if (currentPath.length > 0) {
          paths.push(currentPath);
          currentPath = [];
        }
        penDown = false;

        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
          }
        }
        break;
      }

      case 'PD': {
        // Pen down — start cutting
        penDown = true;

        if (currentPath.length === 0) {
          // Start new path with move-to
          currentPath.push({
            type: 'M',
            points: [
              plotterUnitsToMm(currentX + offsetX),
              plotterUnitsToMm(currentY + offsetY),
            ],
          });
        }

        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
            currentPath.push({
              type: 'L',
              points: [
                plotterUnitsToMm(currentX + offsetX),
                plotterUnitsToMm(currentY + offsetY),
              ],
            });
          }
        }
        break;
      }

      case 'PA': {
        // Plot Absolute
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
            if (penDown) {
              if (currentPath.length === 0) {
                currentPath.push({
                  type: 'M',
                  points: [
                    plotterUnitsToMm(currentX + offsetX),
                    plotterUnitsToMm(currentY + offsetY),
                  ],
                });
              } else {
                currentPath.push({
                  type: 'L',
                  points: [
                    plotterUnitsToMm(currentX + offsetX),
                    plotterUnitsToMm(currentY + offsetY),
                  ],
                });
              }
            }
          }
        }
        break;
      }

      case 'PR': {
        // Plot Relative
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX += inst.params[i];
            currentY += inst.params[i + 1];
            if (penDown) {
              if (currentPath.length === 0) {
                currentPath.push({
                  type: 'M',
                  points: [
                    plotterUnitsToMm(currentX + offsetX),
                    plotterUnitsToMm(currentY + offsetY),
                  ],
                });
              } else {
                currentPath.push({
                  type: 'L',
                  points: [
                    plotterUnitsToMm(currentX + offsetX),
                    plotterUnitsToMm(currentY + offsetY),
                  ],
                });
              }
            }
          }
        }
        break;
      }

      case 'CI': {
        // Circle — approximate as path
        if (inst.params.length >= 1) {
          const radiusMm = plotterUnitsToMm(inst.params[0]);
          const cx = plotterUnitsToMm(currentX + offsetX);
          const cy = plotterUnitsToMm(currentY + offsetY);

          // Approximate circle with 4 arcs
          if (currentPath.length > 0) {
            paths.push(currentPath);
          }
          currentPath = [
            { type: 'M', points: [cx + radiusMm, cy] },
            {
              type: 'A',
              points: [radiusMm, radiusMm, 0, 0, 1, cx - radiusMm, cy],
            },
            {
              type: 'A',
              points: [radiusMm, radiusMm, 0, 0, 1, cx + radiusMm, cy],
            },
            { type: 'Z', points: [] },
          ];
          paths.push(currentPath);
          currentPath = [];
        }
        break;
      }
    }
  }

  // Push remaining path
  if (currentPath.length > 0) {
    paths.push(currentPath);
  }

  return paths;
}

/**
 * Convert canvas paths to an array of Point arrays for rendering.
 */
export function pltToPoints(plt: PLTFile): Point[][] {
  const polylines: Point[][] = [];
  let currentLine: Point[] = [];
  let penDown = false;
  let currentX = 0;
  let currentY = 0;

  const offsetX = -plt.bounds.minX;
  const offsetY = -plt.bounds.minY;

  for (const inst of plt.instructions) {
    switch (inst.command) {
      case 'PU': {
        if (currentLine.length > 0) {
          polylines.push(currentLine);
          currentLine = [];
        }
        penDown = false;
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
          }
        }
        break;
      }
      case 'PD': {
        penDown = true;
        if (currentLine.length === 0) {
          currentLine.push({
            x: plotterUnitsToMm(currentX + offsetX),
            y: plotterUnitsToMm(currentY + offsetY),
          });
        }
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
            currentLine.push({
              x: plotterUnitsToMm(currentX + offsetX),
              y: plotterUnitsToMm(currentY + offsetY),
            });
          }
        }
        break;
      }
      case 'PA': {
        for (let i = 0; i < inst.params.length; i += 2) {
          if (i + 1 < inst.params.length) {
            currentX = inst.params[i];
            currentY = inst.params[i + 1];
            if (penDown) {
              currentLine.push({
                x: plotterUnitsToMm(currentX + offsetX),
                y: plotterUnitsToMm(currentY + offsetY),
              });
            }
          }
        }
        break;
      }
    }
  }

  if (currentLine.length > 0) {
    polylines.push(currentLine);
  }

  return polylines;
}
