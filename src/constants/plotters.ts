/**
 * Plotter device profiles
 * Pre-configured settings for popular vinyl cutter models.
 */

export interface PlotterProfile {
  id: string;
  brand: string;
  model: string;
  protocol: 'hpgl' | 'dmpl' | 'custom';
  maxWidth: number;      // mm
  maxSpeed: number;       // mm/s
  maxPressure: number;    // grams
  resolution: number;     // units per mm (HPGL default: 40 = 0.025mm)
  connectivity: ('bluetooth' | 'ble' | 'usb' | 'wifi' | 'serial')[];
  baudRate: number;
  origin: 'bottom-left' | 'top-left' | 'center';
  features: string[];
}

export const PLOTTER_PROFILES: PlotterProfile[] = [
  // Roland
  {
    id: 'roland-gx24',
    brand: 'Roland',
    model: 'GX-24',
    protocol: 'hpgl',
    maxWidth: 584,
    maxSpeed: 500,
    maxPressure: 300,
    resolution: 40,
    connectivity: ['usb', 'serial'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['crop-marks', 'tangential-control'],
  },
  {
    id: 'roland-gs24',
    brand: 'Roland',
    model: 'GS-24',
    protocol: 'hpgl',
    maxWidth: 584,
    maxSpeed: 500,
    maxPressure: 350,
    resolution: 40,
    connectivity: ['usb', 'serial'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['crop-marks', 'tangential-control', 'perforation'],
  },

  // Graphtec
  {
    id: 'graphtec-ce7000',
    brand: 'Graphtec',
    model: 'CE7000',
    protocol: 'hpgl',
    maxWidth: 584,
    maxSpeed: 600,
    maxPressure: 450,
    resolution: 40,
    connectivity: ['usb', 'wifi'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['crop-marks', 'tangential-control', 'arcs'],
  },
  {
    id: 'graphtec-ce-50',
    brand: 'Graphtec',
    model: 'CE-50',
    protocol: 'hpgl',
    maxWidth: 1524,
    maxSpeed: 800,
    maxPressure: 500,
    resolution: 40,
    connectivity: ['usb', 'wifi', 'bluetooth'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['crop-marks', 'tangential-control', 'arcs', 'barcode'],
  },

  // Silhouette
  {
    id: 'silhouette-cameo-5',
    brand: 'Silhouette',
    model: 'CAMEO 5',
    protocol: 'custom',
    maxWidth: 305,
    maxSpeed: 300,
    maxPressure: 300,
    resolution: 40,
    connectivity: ['usb', 'bluetooth'],
    baudRate: 9600,
    origin: 'top-left',
    features: ['dual-tool', 'matless-cutting'],
  },
  {
    id: 'silhouette-portrait-4',
    brand: 'Silhouette',
    model: 'Portrait 4',
    protocol: 'custom',
    maxWidth: 203,
    maxSpeed: 200,
    maxPressure: 210,
    resolution: 40,
    connectivity: ['usb', 'bluetooth'],
    baudRate: 9600,
    origin: 'top-left',
    features: ['compact'],
  },

  // USCutter
  {
    id: 'uscutter-mh',
    brand: 'USCutter',
    model: 'MH Series',
    protocol: 'hpgl',
    maxWidth: 720,
    maxSpeed: 800,
    maxPressure: 500,
    resolution: 40,
    connectivity: ['usb', 'serial'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['contour-cut'],
  },
  {
    id: 'uscutter-titan3',
    brand: 'USCutter',
    model: 'Titan 3',
    protocol: 'hpgl',
    maxWidth: 720,
    maxSpeed: 1000,
    maxPressure: 600,
    resolution: 40,
    connectivity: ['usb', 'serial', 'wifi'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: ['servo-motor', 'contour-cut', 'arms'],
  },

  // Generic
  {
    id: 'generic-hpgl',
    brand: 'Generic',
    model: 'HPGL Plotter',
    protocol: 'hpgl',
    maxWidth: 720,
    maxSpeed: 500,
    maxPressure: 500,
    resolution: 40,
    connectivity: ['usb', 'serial', 'bluetooth'],
    baudRate: 9600,
    origin: 'bottom-left',
    features: [],
  },
];

export const PLOTTER_BRANDS = [
  'Roland',
  'Graphtec',
  'Silhouette',
  'USCutter',
  'Cricut',
  'GCC',
  'Summa',
  'Mimaki',
  'Generic',
] as const;
