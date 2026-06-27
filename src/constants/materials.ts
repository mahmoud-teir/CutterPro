/**
 * Material presets for vinyl cutter
 * Pre-configured cutting parameters for common materials.
 */

export interface MaterialPreset {
  id: string;
  name: string;
  category: 'vinyl' | 'htv' | 'cardstock' | 'paper' | 'fabric' | 'specialty';
  icon: string;
  color: string;
  settings: {
    speed: number;       // mm/s (typically 10-800)
    pressure: number;    // grams (typically 20-500)
    bladeOffset: number; // mm (typically 0.175-0.50)
    passes: number;      // number of cut passes
    overcut: number;     // mm overcut for clean corners
  };
  description: string;
}

export const MATERIAL_PRESETS: MaterialPreset[] = [
  // Adhesive Vinyl
  {
    id: 'oracal-651',
    name: 'Oracal 651',
    category: 'vinyl',
    icon: 'layers',
    color: '#3B82F6',
    settings: { speed: 200, pressure: 90, bladeOffset: 0.25, passes: 1, overcut: 0.5 },
    description: 'Glossy permanent vinyl for outdoor use',
  },
  {
    id: 'oracal-631',
    name: 'Oracal 631',
    category: 'vinyl',
    icon: 'layers',
    color: '#60A5FA',
    settings: { speed: 250, pressure: 80, bladeOffset: 0.25, passes: 1, overcut: 0.5 },
    description: 'Matte removable vinyl for indoor use',
  },
  {
    id: 'vinyl-generic',
    name: 'Generic Vinyl',
    category: 'vinyl',
    icon: 'layers',
    color: '#93C5FD',
    settings: { speed: 200, pressure: 100, bladeOffset: 0.25, passes: 1, overcut: 0.5 },
    description: 'Standard adhesive vinyl',
  },

  // Heat Transfer Vinyl
  {
    id: 'siser-easyweed',
    name: 'Siser EasyWeed',
    category: 'htv',
    icon: 'thermometer',
    color: '#F59E0B',
    settings: { speed: 150, pressure: 90, bladeOffset: 0.25, passes: 1, overcut: 0.3 },
    description: 'Heat transfer vinyl for garments',
  },
  {
    id: 'htv-glitter',
    name: 'Glitter HTV',
    category: 'htv',
    icon: 'sparkles',
    color: '#FBBF24',
    settings: { speed: 100, pressure: 130, bladeOffset: 0.30, passes: 1, overcut: 0.5 },
    description: 'Glitter heat transfer vinyl',
  },
  {
    id: 'htv-flock',
    name: 'Flock HTV',
    category: 'htv',
    icon: 'cloud',
    color: '#F97316',
    settings: { speed: 80, pressure: 150, bladeOffset: 0.30, passes: 1, overcut: 0.5 },
    description: 'Flocked heat transfer vinyl',
  },

  // Cardstock & Paper
  {
    id: 'cardstock-light',
    name: 'Cardstock (Light)',
    category: 'cardstock',
    icon: 'file',
    color: '#10B981',
    settings: { speed: 150, pressure: 130, bladeOffset: 0.25, passes: 1, overcut: 0.0 },
    description: 'Light cardstock 65lb',
  },
  {
    id: 'cardstock-heavy',
    name: 'Cardstock (Heavy)',
    category: 'cardstock',
    icon: 'file-text',
    color: '#059669',
    settings: { speed: 100, pressure: 180, bladeOffset: 0.25, passes: 2, overcut: 0.0 },
    description: 'Heavy cardstock 110lb',
  },
  {
    id: 'paper-standard',
    name: 'Standard Paper',
    category: 'paper',
    icon: 'file-minus',
    color: '#6EE7B7',
    settings: { speed: 300, pressure: 60, bladeOffset: 0.25, passes: 1, overcut: 0.0 },
    description: 'Standard copy paper 20lb',
  },

  // Specialty
  {
    id: 'stencil-mylar',
    name: 'Mylar Stencil',
    category: 'specialty',
    icon: 'grid',
    color: '#8B5CF6',
    settings: { speed: 80, pressure: 200, bladeOffset: 0.30, passes: 2, overcut: 0.5 },
    description: 'Mylar stencil material',
  },
  {
    id: 'window-tint',
    name: 'Window Tint',
    category: 'specialty',
    icon: 'square',
    color: '#A78BFA',
    settings: { speed: 120, pressure: 70, bladeOffset: 0.25, passes: 1, overcut: 0.3 },
    description: 'Window tint film',
  },
  {
    id: 'magnetic-sheet',
    name: 'Magnetic Sheet',
    category: 'specialty',
    icon: 'magnet',
    color: '#C084FC',
    settings: { speed: 60, pressure: 250, bladeOffset: 0.30, passes: 2, overcut: 0.5 },
    description: 'Thin magnetic sheet material',
  },
];

export const MATERIAL_CATEGORIES = [
  { id: 'vinyl', label: 'Adhesive Vinyl', icon: 'layers' },
  { id: 'htv', label: 'Heat Transfer', icon: 'thermometer' },
  { id: 'cardstock', label: 'Cardstock', icon: 'file' },
  { id: 'paper', label: 'Paper', icon: 'file-minus' },
  { id: 'specialty', label: 'Specialty', icon: 'star' },
] as const;
