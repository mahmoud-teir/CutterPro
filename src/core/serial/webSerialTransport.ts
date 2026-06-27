/**
 * Web Serial Transport
 * Real USB/Serial connectivity for cutting plotters using the Web Serial API.
 * Only available in Chromium-based browsers (Chrome, Edge, Opera, Brave).
 *
 * Handles:
 * - Port selection via browser-native picker
 * - Serial port open/close with configurable baud rate, data bits, parity, flow control
 * - Chunked write with inter-chunk delay to prevent plotter buffer overflows
 * - Optional read stream for handshaking / status queries
 */

export interface SerialPortOptions {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: 'none' | 'even' | 'odd';
  flowControl?: 'none' | 'hardware';
  bufferSize?: number;
}

export interface WebSerialDevice {
  id: string;
  name: string;
  port: SerialPort;
  info: SerialPortInfo;
}

const DEFAULT_OPTIONS: SerialPortOptions = {
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  flowControl: 'none',
  bufferSize: 255,
};

/**
 * Check if the Web Serial API is available in the current environment.
 */
export function isWebSerialSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'serial' in navigator
  );
}

export class WebSerialTransport {
  private port: SerialPort | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private options: SerialPortOptions = { ...DEFAULT_OPTIONS };
  private connected = false;
  private portInfo: SerialPortInfo | null = null;

  /**
   * Request a serial port from the user via the browser's native picker dialog.
   * Must be called from a user-gesture event handler (click, etc).
   *
   * @param filters Optional USB vendor/product ID filters to narrow device list.
   * @returns The selected SerialPort, or null if the user cancelled.
   */
  async requestPort(filters?: SerialPortFilter[]): Promise<SerialPort | null> {
    if (!isWebSerialSupported()) {
      throw new Error('Web Serial API is not supported in this browser.');
    }

    try {
      const port = await navigator.serial.requestPort(
        filters ? { filters } : undefined
      );
      return port;
    } catch (err: any) {
      // User cancelled the picker
      if (err.name === 'NotFoundError') {
        return null;
      }
      throw err;
    }
  }

  /**
   * Open and connect to a serial port.
   */
  async connect(port: SerialPort, options?: Partial<SerialPortOptions>): Promise<void> {
    if (this.connected) {
      await this.disconnect();
    }

    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.port = port;

    try {
      await this.port.open({
        baudRate: this.options.baudRate,
        dataBits: this.options.dataBits,
        stopBits: this.options.stopBits,
        parity: this.options.parity,
        flowControl: this.options.flowControl,
        bufferSize: this.options.bufferSize,
      });

      this.portInfo = this.port.getInfo();
      this.connected = true;

      // Acquire the writer for the lifetime of the connection
      if (this.port.writable) {
        this.writer = this.port.writable.getWriter();
      }
    } catch (err: any) {
      this.port = null;
      this.connected = false;
      throw new Error(`Failed to open serial port: ${err.message}`);
    }
  }

  /**
   * Write string data to the serial port.
   * Data is encoded as UTF-8 and sent in chunks with configurable delay.
   *
   * @param data The string data to send (typically HPGL commands).
   * @param chunkSize Bytes per chunk (default 256).
   * @param chunkDelay Ms delay between chunks (default 50).
   * @param onProgress Optional progress callback (bytesSent, totalBytes).
   */
  async write(
    data: string,
    chunkSize = 256,
    chunkDelay = 50,
    onProgress?: (sent: number, total: number) => void
  ): Promise<void> {
    if (!this.connected || !this.writer) {
      throw new Error('Serial port is not connected.');
    }

    const encoder = new TextEncoder();
    const encoded = encoder.encode(data);
    const total = encoded.byteLength;
    let sent = 0;

    // Send in chunks to prevent plotter buffer overflows
    for (let offset = 0; offset < total; offset += chunkSize) {
      const end = Math.min(offset + chunkSize, total);
      const chunk = encoded.slice(offset, end);

      await this.writer.write(chunk);
      sent += chunk.byteLength;
      onProgress?.(sent, total);

      // Inter-chunk delay for the plotter's buffer to drain
      if (end < total && chunkDelay > 0) {
        await this.delay(chunkDelay);
      }
    }
  }

  /**
   * Read data from the serial port (one-shot read, with timeout).
   * Useful for handshaking or status queries.
   */
  async read(timeoutMs = 3000): Promise<string> {
    if (!this.connected || !this.port?.readable) {
      throw new Error('Serial port is not connected or not readable.');
    }

    const reader = this.port.readable.getReader();
    const decoder = new TextDecoder();
    let result = '';

    try {
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Read timeout')), timeoutMs)
      );

      const readOp = reader.read().then(({ value, done }) => {
        if (done || !value) return '';
        return decoder.decode(value);
      });

      result = await Promise.race([readOp, timeout]);
    } catch (err: any) {
      // Timeout or read error — not critical, just return empty
      if (err.message !== 'Read timeout') {
        console.warn('Serial read error:', err);
      }
    } finally {
      reader.releaseLock();
    }

    return result;
  }

  /**
   * Disconnect and close the serial port.
   */
  async disconnect(): Promise<void> {
    try {
      if (this.writer) {
        await this.writer.close().catch(() => {});
        this.writer = null;
      }
      if (this.reader) {
        await this.reader.cancel().catch(() => {});
        this.reader = null;
      }
      if (this.port) {
        await this.port.close().catch(() => {});
        this.port = null;
      }
    } catch (err) {
      console.warn('Error closing serial port:', err);
    } finally {
      this.connected = false;
      this.portInfo = null;
    }
  }

  /**
   * Check if currently connected.
   */
  isConnected(): boolean {
    return this.connected && this.port !== null;
  }

  /**
   * Get information about the connected port.
   */
  getPortInfo(): SerialPortInfo | null {
    return this.portInfo;
  }

  /**
   * Get a display-friendly device name from port info.
   */
  getDeviceName(): string {
    if (!this.portInfo) return 'Unknown USB Device';

    const vid = this.portInfo.usbVendorId;
    const pid = this.portInfo.usbProductId;

    // Common cutting plotter USB chip vendor IDs
    if (vid) {
      const knownVendors: Record<number, string> = {
        0x1a86: 'CH340 Serial',          // WinChipHead (common Chinese cutters)
        0x0403: 'FTDI Serial',           // Future Technology Devices
        0x067b: 'Prolific Serial',       // Prolific (PL2303)
        0x10c4: 'Silicon Labs Serial',   // CP210x
        0x04d8: 'Microchip USB',         // Microchip Technology
        0x0b4d: 'Graphtec',             // Graphtec Corp
        0x0b75: 'Roland DG',            // Roland DG Corp
      };

      const vendorName = knownVendors[vid] || `USB (${vid.toString(16).toUpperCase()})`;
      return pid ? `${vendorName} [${pid.toString(16).toUpperCase()}]` : vendorName;
    }

    return 'USB Serial Device';
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
