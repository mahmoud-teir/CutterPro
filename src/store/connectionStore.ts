/**
 * Connection Store — manages plotter connectivity state.
 */
import { create } from 'zustand';
import type {
  PlotterDevice,
  ConnectionStatus,
  ConnectionType,
  PlotterStatus,
  CutJob,
} from '../types/plotter';

interface ConnectionState {
  // Connection
  status: ConnectionStatus;
  connectionType: ConnectionType | null;
  device: PlotterDevice | null;
  availableDevices: PlotterDevice[];
  savedDevices: PlotterDevice[];

  // Plotter status
  plotterStatus: PlotterStatus;

  // Jobs
  activeJob: CutJob | null;
  jobQueue: CutJob[];
  jobHistory: CutJob[];

  // Error
  error: string | null;

  // Actions
  setStatus: (status: ConnectionStatus) => void;
  setDevice: (device: PlotterDevice | null) => void;
  setAvailableDevices: (devices: PlotterDevice[]) => void;
  addSavedDevice: (device: PlotterDevice) => void;
  removeSavedDevice: (id: string) => void;
  setActiveJob: (job: CutJob | null) => void;
  updateJobProgress: (jobId: string, progress: number, sentCommands: number) => void;
  addToQueue: (job: CutJob) => void;
  removeFromQueue: (jobId: string) => void;
  completeJob: (jobId: string) => void;
  failJob: (jobId: string, error: string) => void;
  setError: (error: string | null) => void;
  disconnect: () => void;
}

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  status: 'disconnected',
  connectionType: null,
  device: null,
  availableDevices: [],
  savedDevices: [],
  plotterStatus: {
    connected: false,
    device: null,
    currentJob: null,
    bufferUsage: 0,
    position: { x: 0, y: 0 },
    cutting: false,
  },
  activeJob: null,
  jobQueue: [],
  jobHistory: [],
  error: null,

  setStatus: (status) => set({ status }),

  setDevice: (device) =>
    set({
      device,
      status: device ? 'connected' : 'disconnected',
      plotterStatus: {
        ...get().plotterStatus,
        connected: !!device,
        device,
      },
    }),

  setAvailableDevices: (devices) => set({ availableDevices: devices }),

  addSavedDevice: (device) =>
    set((state) => ({
      savedDevices: [
        ...state.savedDevices.filter((d) => d.id !== device.id),
        device,
      ],
    })),

  removeSavedDevice: (id) =>
    set((state) => ({
      savedDevices: state.savedDevices.filter((d) => d.id !== id),
    })),

  setActiveJob: (job) =>
    set((state) => ({
      activeJob: job,
      plotterStatus: {
        ...state.plotterStatus,
        currentJob: job,
        cutting: !!job,
      },
    })),

  updateJobProgress: (jobId, progress, sentCommands) =>
    set((state) => {
      if (state.activeJob?.id !== jobId) return {};
      const updated = { ...state.activeJob, progress, sentCommands };
      return {
        activeJob: updated,
        plotterStatus: { ...state.plotterStatus, currentJob: updated },
      };
    }),

  addToQueue: (job) =>
    set((state) => ({
      jobQueue: [...state.jobQueue, job],
    })),

  removeFromQueue: (jobId) =>
    set((state) => ({
      jobQueue: state.jobQueue.filter((j) => j.id !== jobId),
    })),

  completeJob: (jobId) =>
    set((state) => {
      const completed = state.activeJob?.id === jobId
        ? { ...state.activeJob, status: 'completed' as const, progress: 100, completedAt: Date.now() }
        : state.jobQueue.find((j) => j.id === jobId);

      return {
        activeJob: state.activeJob?.id === jobId ? null : state.activeJob,
        jobQueue: state.jobQueue.filter((j) => j.id !== jobId),
        jobHistory: completed
          ? [{ ...completed, status: 'completed' as const }, ...state.jobHistory]
          : state.jobHistory,
        plotterStatus: {
          ...state.plotterStatus,
          cutting: state.activeJob?.id === jobId ? false : state.plotterStatus.cutting,
          currentJob: state.activeJob?.id === jobId ? null : state.plotterStatus.currentJob,
        },
      };
    }),

  failJob: (jobId, error) =>
    set((state) => ({
      activeJob: state.activeJob?.id === jobId ? null : state.activeJob,
      jobHistory: state.activeJob?.id === jobId
        ? [{ ...state.activeJob, status: 'failed' as const, error }, ...state.jobHistory]
        : state.jobHistory,
      plotterStatus: {
        ...state.plotterStatus,
        cutting: false,
        currentJob: null,
      },
    })),

  setError: (error) => set({ error }),

  disconnect: () =>
    set({
      status: 'disconnected',
      device: null,
      connectionType: null,
      plotterStatus: {
        connected: false,
        device: null,
        currentJob: null,
        bufferUsage: 0,
        position: { x: 0, y: 0 },
        cutting: false,
      },
      error: null,
    }),
}));
