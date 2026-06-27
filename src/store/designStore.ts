/**
 * Design Store — manages canvas state, objects, layers, selection.
 */
import { create } from 'zustand';
import type { CanvasObject, ToolType, Layer, Point } from '../types/canvas';

interface DesignState {
  // Canvas objects
  objects: Record<string, CanvasObject>;
  layers: Layer[];
  selectedIds: string[];
  activeTool: ToolType;

  // Viewport
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };

  // Canvas size
  canvas: {
    width: number;
    height: number;
    unit: 'mm' | 'in' | 'px';
  };

  // Grid
  grid: {
    visible: boolean;
    size: number;
    snap: boolean;
  };

  // History
  undoStack: string[]; // serialized state snapshots
  redoStack: string[];

  // Actions
  setActiveTool: (tool: ToolType) => void;
  addObject: (obj: CanvasObject) => void;
  updateObject: (id: string, updates: Partial<CanvasObject>) => void;
  deleteObjects: (ids: string[]) => void;
  setSelection: (ids: string[]) => void;
  clearSelection: () => void;
  setViewport: (viewport: Partial<DesignState['viewport']>) => void;
  setCanvas: (canvas: Partial<DesignState['canvas']>) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
  addLayer: (layer: Layer) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, updates: Partial<Layer>) => void;
  clearCanvas: () => void;
  loadTemplate: (template: any) => void;
  duplicateObjects: (ids: string[]) => void;
  undo: () => void;
  redo: () => void;
  saveHistorySnapshot: () => void;
}

const DEFAULT_LAYER: Layer = {
  id: 'layer-1',
  name: 'Layer 1',
  color: '#3B82F6',
  visible: true,
  locked: false,
  objects: [],
};

export const useDesignStore = create<DesignState>((set, get) => ({
  objects: {},
  layers: [DEFAULT_LAYER],
  selectedIds: [],
  activeTool: 'select',
  viewport: { x: 0, y: 0, zoom: 1 },
  canvas: { width: 300, height: 300, unit: 'mm' },
  grid: { visible: true, size: 10, snap: false },
  undoStack: [],
  redoStack: [],

  setActiveTool: (tool) => set({ activeTool: tool }),

  addObject: (obj) =>
    set((state) => ({
      objects: { ...state.objects, [obj.id]: obj },
      layers: state.layers.map((l, i) =>
        i === 0 ? { ...l, objects: [...l.objects, obj.id] } : l
      ),
    })),

  updateObject: (id, updates) =>
    set((state) => ({
      objects: {
        ...state.objects,
        [id]: { ...state.objects[id], ...updates },
      },
    })),

  deleteObjects: (ids) =>
    set((state) => {
      const newObjects = { ...state.objects };
      ids.forEach((id) => delete newObjects[id]);
      return {
        objects: newObjects,
        selectedIds: state.selectedIds.filter((id) => !ids.includes(id)),
        layers: state.layers.map((l) => ({
          ...l,
          objects: l.objects.filter((oid) => !ids.includes(oid)),
        })),
      };
    }),

  setSelection: (ids) => set({ selectedIds: ids }),
  clearSelection: () => set({ selectedIds: [] }),

  duplicateObjects: (ids) =>
    set((state) => {
      const newObjects = { ...state.objects };
      const newIds: string[] = [];
      const newLayerObjects = [...state.layers[0].objects];

      ids.forEach((id) => {
        const obj = state.objects[id];
        if (obj) {
          const newId = `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          newObjects[newId] = {
            ...obj,
            id: newId,
            transform: {
              ...obj.transform,
              x: obj.transform.x + 10,
              y: obj.transform.y + 10,
            },
          };
          newIds.push(newId);
          newLayerObjects.push(newId);
        }
      });

      return {
        objects: newObjects,
        selectedIds: newIds,
        layers: state.layers.map((l, i) =>
          i === 0 ? { ...l, objects: newLayerObjects } : l
        ),
      };
    }),

  saveHistorySnapshot: () =>
    set((state) => {
      const snapshot = JSON.stringify({ objects: state.objects, layers: state.layers });
      // Only save if it's different from the last state
      if (state.undoStack.length > 0 && state.undoStack[state.undoStack.length - 1] === snapshot) {
        return state;
      }
      return {
        undoStack: [...state.undoStack, snapshot].slice(-20), // Keep last 20 states
        redoStack: [],
      };
    }),

  undo: () =>
    set((state) => {
      if (state.undoStack.length === 0) return state;
      
      const currentSnapshot = JSON.stringify({ objects: state.objects, layers: state.layers });
      const previousSnapshot = state.undoStack[state.undoStack.length - 1];
      const newUndoStack = state.undoStack.slice(0, -1);
      
      const parsed = JSON.parse(previousSnapshot);
      return {
        objects: parsed.objects,
        layers: parsed.layers,
        selectedIds: [],
        undoStack: newUndoStack,
        redoStack: [...state.redoStack, currentSnapshot],
      };
    }),

  redo: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      
      const currentSnapshot = JSON.stringify({ objects: state.objects, layers: state.layers });
      const nextSnapshot = state.redoStack[state.redoStack.length - 1];
      const newRedoStack = state.redoStack.slice(0, -1);
      
      const parsed = JSON.parse(nextSnapshot);
      return {
        objects: parsed.objects,
        layers: parsed.layers,
        selectedIds: [],
        undoStack: [...state.undoStack, currentSnapshot],
        redoStack: newRedoStack,
      };
    }),

  setViewport: (viewport) =>
    set((state) => ({
      viewport: { ...state.viewport, ...viewport },
    })),

  setCanvas: (canvas) =>
    set((state) => ({
      canvas: { ...state.canvas, ...canvas },
    })),

  toggleGrid: () =>
    set((state) => ({
      grid: { ...state.grid, visible: !state.grid.visible },
    })),

  toggleSnap: () =>
    set((state) => ({
      grid: { ...state.grid, snap: !state.grid.snap },
    })),

  addLayer: (layer) =>
    set((state) => ({
      layers: [...state.layers, layer],
    })),

  removeLayer: (id) =>
    set((state) => ({
      layers: state.layers.filter((l) => l.id !== id),
    })),

  updateLayer: (id, updates) =>
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id === id ? { ...l, ...updates } : l
      ),
    })),

  clearCanvas: () =>
    set({
      objects: {},
      layers: [{ ...DEFAULT_LAYER, objects: [] }],
      selectedIds: [],
      undoStack: [],
      redoStack: [],
    }),

  loadTemplate: (template) => {
    // Basic conversion logic to map template objects into store state
    const objectsRecord: Record<string, CanvasObject> = {};
    if (template.objects && Array.isArray(template.objects)) {
      template.objects.forEach((obj: any) => {
        objectsRecord[obj.id] = { ...obj, visible: true, locked: false, layerOrder: 0, name: obj.type };
      });
    }
    set({
      objects: objectsRecord,
      layers: template.layers && template.layers.length > 0 ? template.layers : [{ ...DEFAULT_LAYER, objects: Object.keys(objectsRecord) }],
      canvas: template.canvas || { width: 300, height: 300, unit: 'mm' },
      selectedIds: [],
      undoStack: [],
      redoStack: [],
    });
  },
}));
