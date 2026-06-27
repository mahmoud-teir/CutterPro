/**
 * HPGL Path Optimizer
 * Reduces travel distance and optimizes cut order for efficiency.
 */
import type { Point } from '../../types/canvas';
import { distance } from '../../utils/math';

interface CutPath {
  id: string;
  points: Point[];
  closed: boolean;
}

/**
 * Optimize cut paths to minimize travel distance between shapes.
 * Uses nearest-neighbor heuristic for path ordering.
 */
export function optimizeCutOrder(paths: CutPath[]): CutPath[] {
  if (paths.length <= 1) return paths;

  const ordered: CutPath[] = [];
  const remaining = [...paths];
  let currentPos: Point = { x: 0, y: 0 };

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const path = remaining[i];
      if (path.points.length === 0) continue;

      // Check distance to start of path
      const dStart = distance(currentPos, path.points[0]);
      // Check distance to end of path (could cut in reverse)
      const dEnd = distance(currentPos, path.points[path.points.length - 1]);
      const d = Math.min(dStart, dEnd);

      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    const nearest = remaining.splice(nearestIdx, 1)[0];
    
    // Reverse path if end is closer than start
    if (nearest.points.length > 1) {
      const dStart = distance(currentPos, nearest.points[0]);
      const dEnd = distance(currentPos, nearest.points[nearest.points.length - 1]);
      if (dEnd < dStart && !nearest.closed) {
        nearest.points.reverse();
      }
    }

    ordered.push(nearest);
    currentPos = nearest.points[nearest.points.length - 1] || currentPos;
  }

  return ordered;
}

/**
 * Remove redundant points from a path (simplification).
 * Uses the Ramer-Douglas-Peucker algorithm.
 */
export function simplifyPath(points: Point[], tolerance: number = 0.5): Point[] {
  if (points.length <= 2) return points;

  // Find the point with maximum distance from line segment
  let maxDist = 0;
  let maxIdx = 0;

  const start = points[0];
  const end = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], start, end);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }

  // If max distance is greater than tolerance, recursively simplify
  if (maxDist > tolerance) {
    const left = simplifyPath(points.slice(0, maxIdx + 1), tolerance);
    const right = simplifyPath(points.slice(maxIdx), tolerance);
    return [...left.slice(0, -1), ...right];
  }

  return [start, end];
}

/**
 * Calculate the perpendicular distance from a point to a line segment.
 */
function perpendicularDistance(point: Point, lineStart: Point, lineEnd: Point): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) return distance(point, lineStart);

  const num = Math.abs(dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x);
  return num / Math.sqrt(lenSq);
}

/**
 * Remove duplicate consecutive points from a path.
 */
export function removeDuplicatePoints(points: Point[], threshold: number = 0.01): Point[] {
  if (points.length <= 1) return points;

  const result = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (distance(points[i], result[result.length - 1]) > threshold) {
      result.push(points[i]);
    }
  }
  return result;
}

/**
 * Calculate total cutting distance for a set of paths.
 */
export function calculateTotalDistance(paths: CutPath[]): { cutting: number; travel: number } {
  let cutting = 0;
  let travel = 0;
  let currentPos: Point = { x: 0, y: 0 };

  for (const path of paths) {
    if (path.points.length === 0) continue;

    // Travel to path start
    travel += distance(currentPos, path.points[0]);

    // Cutting along path
    for (let i = 1; i < path.points.length; i++) {
      cutting += distance(path.points[i - 1], path.points[i]);
    }

    currentPos = path.points[path.points.length - 1];
  }

  // Return to origin
  travel += distance(currentPos, { x: 0, y: 0 });

  return { cutting, travel };
}

/**
 * Estimate cut time in seconds based on speed and distances.
 */
export function estimateCutTime(
  paths: CutPath[],
  cutSpeed: number, // mm/s
  travelSpeed: number = cutSpeed * 2 // travel is usually faster
): number {
  const { cutting, travel } = calculateTotalDistance(paths);
  return cutting / cutSpeed + travel / travelSpeed;
}
