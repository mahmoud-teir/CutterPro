/**
 * Settings Store — manages app-wide settings and preferences.
 */
import { create } from 'zustand';

interface SettingsState {
  // Units
  unit: 'mm' | 'in';

  // Canvas defaults
  defaultCanvasWidth: number;
  defaultCanvasHeight: number;
  gridSize: number;
  snapEnabled: boolean;
  showGrid: boolean;

  // Plotter defaults
  defaultSpeed: number;
  defaultPressure: number;
  defaultBladeOffset: number;
  selectedPlotterProfile: string | null;
  selectedMaterialPreset: string | null;

  // Connection
  preferredConnectionType: 'bluetooth' | 'ble' | 'wifi' | 'auto';
  connectionTimeout: number;

  // Appearance
  theme: 'dark' | 'light' | 'system';

  // Actions
  setUnit: (unit: 'mm' | 'in') => void;
  setDefaultCanvasSize: (width: number, height: number) => void;
  setGridSize: (size: number) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setShowGrid: (show: boolean) => void;
  setDefaultCutSettings: (settings: {
    speed?: number;
    pressure?: number;
    bladeOffset?: number;
  }) => void;
  setSelectedPlotterProfile: (id: string | null) => void;
  setSelectedMaterialPreset: (id: string | null) => void;
  setPreferredConnectionType: (type: 'bluetooth' | 'ble' | 'wifi' | 'auto') => void;
  setTheme: (theme: 'dark' | 'light' | 'system') => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  unit: 'mm',
  defaultCanvasWidth: 300,
  defaultCanvasHeight: 300,
  gridSize: 10,
  snapEnabled: true,
  showGrid: true,
  defaultSpeed: 200,
  defaultPressure: 100,
  defaultBladeOffset: 0.25,
  selectedPlotterProfile: null,
  selectedMaterialPreset: null,
  preferredConnectionType: 'auto',
  connectionTimeout: 10000,
  theme: 'dark',

  setUnit: (unit) => set({ unit }),
  setDefaultCanvasSize: (width, height) =>
    set({ defaultCanvasWidth: width, defaultCanvasHeight: height }),
  setGridSize: (size) => set({ gridSize: size }),
  setSnapEnabled: (enabled) => set({ snapEnabled: enabled }),
  setShowGrid: (show) => set({ showGrid: show }),
  setDefaultCutSettings: (settings) =>
    set((state) => ({
      ...(settings.speed !== undefined && { defaultSpeed: settings.speed }),
      ...(settings.pressure !== undefined && { defaultPressure: settings.pressure }),
      ...(settings.bladeOffset !== undefined && { defaultBladeOffset: settings.bladeOffset }),
    })),
  setSelectedPlotterProfile: (id) => set({ selectedPlotterProfile: id }),
  setSelectedMaterialPreset: (id) => set({ selectedMaterialPreset: id }),
  setPreferredConnectionType: (type) => set({ preferredConnectionType: type }),
  setTheme: (theme) => set({ theme }),
}));
