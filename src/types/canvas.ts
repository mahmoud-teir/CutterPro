/**
 * Canvas type definitions
 * Core data structures for the design canvas engine.
 */

export type ShapeType =
  | 'rectangle'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polyline'
  | 'polygon'
  | 'star'
  | 'path'
  | 'text'
  | 'group'
  | 'image';

export type ToolType =
  | 'select'
  | 'rectangle'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polygon'
  | 'star'
  | 'pen'
  | 'text'
  | 'eraser'
  | 'hand'
  | 'zoom';

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Transform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number; // degrees
}

export interface PathCommand {
  type: 'M' | 'L' | 'C' | 'Q' | 'A' | 'Z';
  points: number[];
}

export interface CanvasObject {
  id: string;
  type: ShapeType;
  name: string;
  transform: Transform;
  size: Size;
  style: ObjectStyle;
  path?: PathCommand[];
  text?: TextProperties;
  children?: string[]; // for groups
  locked: boolean;
  visible: boolean;
  layerOrder: number;
}

export interface ObjectStyle {
  fill: string | null;
  fillOpacity: number;
  stroke: string;
  strokeWidth: number;
  strokeOpacity: number;
  strokeDashArray?: number[];
  strokeLineCap?: 'butt' | 'round' | 'square';
  strokeLineJoin?: 'miter' | 'round' | 'bevel';
}

export interface TextProperties {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textAlign: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
}

export interface Layer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
  objects: string[]; // object IDs
}

export interface CanvasState {
  objects: Record<string, CanvasObject>;
  layers: Layer[];
  selectedIds: string[];
  activeTool: ToolType;
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
  canvas: {
    width: number;
    height: number;
    unit: 'mm' | 'in' | 'px';
  };
  grid: {
    visible: boolean;
    size: number;
    snap: boolean;
  };
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  description: string;
  state: CanvasState;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
