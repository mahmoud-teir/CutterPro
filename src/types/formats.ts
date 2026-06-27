/**
 * File format type definitions
 * Types for PLT, TPL, PFL, and SVG file formats.
 */

// ============================================
// PLT / HPGL Format
// ============================================

export type HPGLCommand =
  | 'IN'  // Initialize
  | 'SP'  // Select Pen
  | 'PU'  // Pen Up
  | 'PD'  // Pen Down
  | 'PA'  // Plot Absolute
  | 'PR'  // Plot Relative
  | 'AA'  // Arc Absolute
  | 'AR'  // Arc Relative
  | 'CI'  // Circle
  | 'LT'  // Line Type
  | 'VS'  // Velocity Select
  | 'FS'  // Force Select
  | 'CT'  // Chord Tolerance;

export interface HPGLInstruction {
  command: HPGLCommand;
  params: number[];
}

export interface PLTFile {
  version: string;
  instructions: HPGLInstruction[];
  bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
  metadata: {
    width: number;  // mm
    height: number; // mm
    units: number;  // plotter units per mm
  };
}

// ============================================
// TPL Template Format (Custom JSON)
// ============================================

export interface TPLFile {
  format: 'cutterPro-tpl';
  version: '1.0';
  name: string;
  category: string;
  tags: string[];
  canvas: {
    width: number;
    height: number;
    unit: 'mm' | 'in';
  };
  layers: {
    id: string;
    name: string;
    color: string;
    visible: boolean;
    locked: boolean;
  }[];
  objects: {
    id: string;
    type: string;
    layerId: string;
    transform: {
      x: number;
      y: number;
      scaleX: number;
      scaleY: number;
      rotation: number;
    };
    size: { width: number; height: number };
    style: {
      fill: string | null;
      stroke: string;
      strokeWidth: number;
    };
    path?: { type: string; points: number[] }[];
    text?: {
      content: string;
      fontFamily: string;
      fontSize: number;
    };
  }[];
  metadata: {
    author: string;
    createdAt: string;
    updatedAt: string;
    description: string;
    thumbnail?: string; // base64 encoded
  };
}

// ============================================
// PFL Profile Format (Custom JSON)
// ============================================

export interface PFLFile {
  format: 'cutterPro-pfl';
  version: '1.0';
  name: string;
  material: {
    id: string;
    name: string;
    category: string;
  };
  settings: {
    speed: number;
    pressure: number;
    bladeOffset: number;
    passes: number;
    overcut: number;
  };
  plotter: {
    model: string;
    protocol: 'hpgl' | 'dmpl' | 'custom';
    baudRate: number;
    origin: 'bottom-left' | 'top-left' | 'center';
  };
  metadata: {
    author: string;
    createdAt: string;
    updatedAt: string;
    notes: string;
  };
}

// ============================================
// File Import/Export
// ============================================

export type SupportedFormat = 'plt' | 'tpl' | 'pfl' | 'svg';

export interface FileInfo {
  name: string;
  format: SupportedFormat;
  size: number;
  uri: string;
  createdAt: number;
  modifiedAt: number;
}

export interface ImportResult {
  success: boolean;
  format: SupportedFormat;
  data?: PLTFile | TPLFile | PFLFile | string; // string for SVG
  error?: string;
}

export interface ExportOptions {
  format: SupportedFormat;
  filename: string;
  optimize?: boolean; // path optimization for PLT
  includeMetadata?: boolean;
}
