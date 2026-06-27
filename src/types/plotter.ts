/**
 * Plotter type definitions
 * Types for plotter connectivity, protocols, and job management.
 */

export type ConnectionType = 'bluetooth' | 'ble' | 'wifi' | 'usb';
export type ConnectionStatus = 'disconnected' | 'scanning' | 'connecting' | 'connected' | 'error';
export type JobStatus = 'queued' | 'cutting' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface PlotterDevice {
  id: string;
  name: string;
  type: ConnectionType;
  address: string; // MAC address or IP
  signalStrength?: number; // RSSI for Bluetooth
  paired?: boolean;
  lastConnected?: number; // timestamp
  profileId?: string; // linked PlotterProfile
}

export interface ConnectionConfig {
  type: ConnectionType;
  deviceId: string;
  baudRate: number;
  timeout: number; // ms
  retryAttempts: number;
  chunkSize: number; // bytes per transmission chunk
  chunkDelay: number; // ms delay between chunks

  // Web Serial specific options (USB connections)
  serialOptions?: {
    dataBits?: 7 | 8;
    stopBits?: 1 | 2;
    parity?: 'none' | 'even' | 'odd';
    flowControl?: 'none' | 'hardware';
  };
}

export interface CutSettings {
  speed: number;
  pressure: number;
  bladeOffset: number;
  passes: number;
  overcut: number;
  mirrorX: boolean;
  mirrorY: boolean;
  originX: number; // starting position
  originY: number;
}

export interface CutJob {
  id: string;
  name: string;
  status: JobStatus;
  progress: number; // 0-100
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  settings: CutSettings;
  materialId: string;
  designId: string;
  estimatedTime: number; // seconds
  totalCommands: number;
  sentCommands: number;
  error?: string;
}

export interface PlotterStatus {
  connected: boolean;
  device: PlotterDevice | null;
  currentJob: CutJob | null;
  bufferUsage: number; // 0-100%
  position: { x: number; y: number };
  cutting: boolean;
}
