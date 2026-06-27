/**
 * Connection Manager
 * Unified abstraction layer for plotter connectivity.
 * Supports Bluetooth Classic (Android), BLE (iOS+Android), WiFi/TCP,
 * and USB Serial (Web via Web Serial API).
 */
import type {
  PlotterDevice,
  ConnectionType,
  ConnectionConfig,
  ConnectionStatus,
} from '../../types/plotter';
import {
  WebSerialTransport,
  isWebSerialSupported,
  type SerialPortOptions,
} from '../serial/webSerialTransport';

export interface ConnectionTransport {
  type: ConnectionType;
  scan(): Promise<PlotterDevice[]>;
  connect(device: PlotterDevice, config: ConnectionConfig): Promise<void>;
  disconnect(): Promise<void>;
  write(data: string): Promise<void>;
  isConnected(): boolean;
  onStatusChange(callback: (status: ConnectionStatus) => void): void;
}

/**
 * Connection Manager — orchestrates device discovery and communication.
 */
export class ConnectionManager {
  private transport: ConnectionTransport | null = null;
  private statusListeners: ((status: ConnectionStatus) => void)[] = [];
  private currentDevice: PlotterDevice | null = null;
  private config: ConnectionConfig | null = null;

  // Web Serial transport (available on web/Chromium only)
  private serialTransport: WebSerialTransport | null = null;
  private isSerialConnection = false;

  constructor() {
    // Initialize serial transport if Web Serial API is available
    if (isWebSerialSupported()) {
      this.serialTransport = new WebSerialTransport();
    }
  }

  /**
   * Check if USB/Serial connection is available in this environment.
   */
  isSerialSupported(): boolean {
    return isWebSerialSupported();
  }

  /**
   * Connect to a plotter via USB Serial (Web Serial API).
   * This triggers the browser's native port picker dialog.
   *
   * Must be called from a user-gesture event handler.
   *
   * @param baudRate Serial baud rate (default 9600).
   * @param options Additional serial port options.
   * @returns The connected PlotterDevice, or null if the user cancelled.
   */
  async connectSerial(
    baudRate = 9600,
    options?: Partial<SerialPortOptions>
  ): Promise<PlotterDevice | null> {
    if (!this.serialTransport) {
      throw new Error('Web Serial is not supported in this environment.');
    }

    this.notifyStatus('connecting');

    try {
      // Open the browser's native port picker
      const port = await this.serialTransport.requestPort();
      if (!port) {
        // User cancelled
        this.notifyStatus('disconnected');
        return null;
      }

      // Open the port
      await this.serialTransport.connect(port, {
        baudRate,
        ...options,
      });

      // Build a PlotterDevice from the serial connection
      const deviceName = this.serialTransport.getDeviceName();
      const portInfo = this.serialTransport.getPortInfo();
      const device: PlotterDevice = {
        id: `usb-${portInfo?.usbVendorId || 'unknown'}-${portInfo?.usbProductId || 'unknown'}-${Date.now()}`,
        name: deviceName,
        type: 'usb',
        address: portInfo
          ? `VID:${(portInfo.usbVendorId || 0).toString(16).toUpperCase()} PID:${(portInfo.usbProductId || 0).toString(16).toUpperCase()}`
          : 'USB Serial',
        paired: true,
      };

      this.currentDevice = device;
      this.isSerialConnection = true;
      this.config = {
        type: 'usb',
        deviceId: device.id,
        baudRate,
        timeout: 10000,
        retryAttempts: 3,
        chunkSize: 256,
        chunkDelay: 50,
        serialOptions: options ? {
          dataBits: options.dataBits,
          stopBits: options.stopBits,
          parity: options.parity,
          flowControl: options.flowControl,
        } : undefined,
      };

      this.notifyStatus('connected');
      return device;
    } catch (err: any) {
      this.notifyStatus('error');
      throw new Error(`USB Serial connection failed: ${err.message}`);
    }
  }

  /**
   * Scan for available devices across all transports.
   */
  async scanDevices(): Promise<PlotterDevice[]> {
    // In production, this would scan BLE, BT Classic, and network
    // For now, return simulated devices
    return [
      {
        id: 'bt-001',
        name: 'Roland GX-24',
        type: 'bluetooth',
        address: 'AA:BB:CC:DD:EE:01',
        signalStrength: -45,
        paired: true,
      },
      {
        id: 'ble-001',
        name: 'Graphtec CE7000',
        type: 'ble',
        address: 'AA:BB:CC:DD:EE:02',
        signalStrength: -35,
        paired: false,
      },
      {
        id: 'wifi-001',
        name: 'USCutter Titan 3',
        type: 'wifi',
        address: '192.168.1.100',
        signalStrength: -20,
        paired: false,
      },
    ];
  }

  /**
   * Connect to a plotter device (simulated for BT/BLE/WiFi).
   */
  async connect(device: PlotterDevice, config?: Partial<ConnectionConfig>): Promise<void> {
    this.currentDevice = device;
    this.isSerialConnection = false;
    this.config = {
      type: device.type,
      deviceId: device.id,
      baudRate: config?.baudRate ?? 9600,
      timeout: config?.timeout ?? 10000,
      retryAttempts: config?.retryAttempts ?? 3,
      chunkSize: config?.chunkSize ?? 1024,
      chunkDelay: config?.chunkDelay ?? 50,
    };

    this.notifyStatus('connecting');

    // Simulate connection delay
    await this.delay(1500);
    this.notifyStatus('connected');
  }

  /**
   * Disconnect from the current device.
   */
  async disconnect(): Promise<void> {
    if (this.isSerialConnection && this.serialTransport) {
      await this.serialTransport.disconnect();
    }
    this.currentDevice = null;
    this.transport = null;
    this.isSerialConnection = false;
    this.notifyStatus('disconnected');
  }

  /**
   * Send HPGL data to the plotter in chunks.
   * Routes through the real serial transport when connected via USB,
   * or simulates transmission for BT/BLE/WiFi demo connections.
   */
  async sendData(
    hpglData: string,
    onProgress?: (sent: number, total: number) => void
  ): Promise<void> {
    if (!this.config) throw new Error('Not connected');

    // ── Real USB Serial transmission ──
    if (this.isSerialConnection && this.serialTransport?.isConnected()) {
      const chunkSize = this.config.chunkSize;
      const chunkDelay = this.config.chunkDelay;

      await this.serialTransport.write(hpglData, chunkSize, chunkDelay, onProgress);
      return;
    }

    // ── Simulated transmission (BT/BLE/WiFi demo) ──
    const chunkSize = this.config.chunkSize;
    const chunkDelay = this.config.chunkDelay;
    const totalBytes = hpglData.length;
    let sent = 0;

    const chunks: string[] = [];
    for (let i = 0; i < totalBytes; i += chunkSize) {
      chunks.push(hpglData.substring(i, i + chunkSize));
    }

    for (const chunk of chunks) {
      await this.delay(chunkDelay);
      sent += chunk.length;
      onProgress?.(sent, totalBytes);
    }
  }

  /**
   * Send a single HPGL command (e.g., "IN;" to initialize).
   */
  async sendCommand(command: string): Promise<void> {
    if (!command.endsWith(';')) {
      command += ';';
    }
    await this.sendData(command);
  }

  /**
   * Test connection by sending an initialize command.
   * For USB Serial, also attempts to read a response.
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.sendCommand('IN');

      // For serial connections, try to read a response
      if (this.isSerialConnection && this.serialTransport?.isConnected()) {
        try {
          const response = await this.serialTransport.read(2000);
          console.log('Plotter response:', response || '(no response)');
        } catch {
          // No response is OK — many plotters don't respond to IN
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get the currently connected device.
   */
  getDevice(): PlotterDevice | null {
    return this.currentDevice;
  }

  /**
   * Check if connected.
   */
  isConnected(): boolean {
    if (this.isSerialConnection) {
      return this.serialTransport?.isConnected() ?? false;
    }
    return this.currentDevice !== null;
  }

  /**
   * Check if the current connection is a real USB Serial connection.
   */
  isUsbConnection(): boolean {
    return this.isSerialConnection;
  }

  /**
   * Register a status change listener.
   */
  onStatusChange(callback: (status: ConnectionStatus) => void): () => void {
    this.statusListeners.push(callback);
    return () => {
      this.statusListeners = this.statusListeners.filter((cb) => cb !== callback);
    };
  }

  private notifyStatus(status: ConnectionStatus) {
    this.statusListeners.forEach((cb) => cb(status));
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/** Singleton instance */
export const connectionManager = new ConnectionManager();
