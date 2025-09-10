// Weighbridge Service for Mettler Toledo 8142 Pro Plus
// Uses Web Serial API to communicate with the weighbridge machine

interface WeighbridgeConfig {
  baudRate: number;
  dataBits: number;
  stopBits: number;
  parity: 'none' | 'even' | 'odd';
  flowControl: 'none' | 'hardware';
}

interface WeightReading {
  weight: number;
  unit: string;
  stable: boolean;
  timestamp: Date;
  raw: string;
}

class WeighbridgeService {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private isConnected = false;
  private buffer = '';

  // Default configuration for Mettler Toledo 8142 Pro Plus
  private config: WeighbridgeConfig = {
    baudRate: 9600,    // Standard baud rate for MT 8142
    dataBits: 8,
    stopBits: 1,
    parity: 'none',
    flowControl: 'none'
  };

  // Command codes for Mettler Toledo 8142 Pro Plus
  private readonly COMMANDS = {
    READ_STABLE_WEIGHT: 'S\r\n',      // Send stable weight
    READ_IMMEDIATE: 'SI\r\n',          // Send immediate weight
    ZERO: 'Z\r\n',                     // Zero the scale
    TARE: 'T\r\n',                     // Tare the scale
    CLEAR_TARE: 'C\r\n',               // Clear tare
  };

  constructor(customConfig?: Partial<WeighbridgeConfig>) {
    if (customConfig) {
      this.config = { ...this.config, ...customConfig };
    }
  }

  // Check if Web Serial API is supported
  isSupported(): boolean {
    return 'serial' in navigator;
  }

  // Request and connect to serial port
  async connect(preSelectedPort?: SerialPort): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
    }

    try {
      // Use pre-selected port if provided, otherwise request one
      if (preSelectedPort) {
        this.port = preSelectedPort;
      } else {
        // Request port access from user with filters for common weighbridge devices
        this.port = await navigator.serial.requestPort({
          filters: [
            // Mettler Toledo common USB-to-Serial adapters
            { usbVendorId: 0x0403, usbProductId: 0x6001 }, // FTDI FT232
            { usbVendorId: 0x067B, usbProductId: 0x2303 }, // Prolific PL2303
            { usbVendorId: 0x10C4, usbProductId: 0xEA60 }, // CP210x
            { usbVendorId: 0x1A86, usbProductId: 0x7523 }, // CH340
            // Add more as needed
          ].filter(Boolean) // Remove any undefined entries
        }).catch(() => {
          // If filtered request fails, try without filters
          return navigator.serial.requestPort({ filters: [] });
        });
      }

      // Open the port with configuration
      await this.port.open({
        baudRate: this.config.baudRate,
        dataBits: this.config.dataBits,
        stopBits: this.config.stopBits,
        parity: this.config.parity,
        flowControl: this.config.flowControl
      });

      // Setup reader and writer
      if (this.port.readable && this.port.writable) {
        this.reader = this.port.readable.getReader();
        this.writer = this.port.writable.getWriter();
        this.isConnected = true;
        
        // Start reading data continuously
        this.startReading();
      } else {
        throw new Error('Port is not readable or writable');
      }
    } catch (error) {
      console.error('Failed to connect to weighbridge:', error);
      throw error;
    }
  }

  // Disconnect from serial port
  async disconnect(): Promise<void> {
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }

      if (this.writer) {
        await this.writer.close();
        this.writer.releaseLock();
        this.writer = null;
      }

      if (this.port) {
        await this.port.close();
        this.port = null;
      }

      this.isConnected = false;
    } catch (error) {
      console.error('Error disconnecting from weighbridge:', error);
      throw error;
    }
  }

  // Start continuous reading from the port
  private async startReading(): Promise<void> {
    if (!this.reader) return;

    try {
      while (true) {
        const { value, done } = await this.reader.read();
        if (done) break;
        
        // Decode and add to buffer
        const text = this.decoder.decode(value);
        this.buffer += text;
        
        // Process complete messages (ending with CR LF)
        const messages = this.buffer.split('\r\n');
        this.buffer = messages.pop() || ''; // Keep incomplete message in buffer
        
        for (const message of messages) {
          if (message.trim()) {
            this.processMessage(message);
          }
        }
      }
    } catch (error) {
      console.error('Error reading from weighbridge:', error);
    }
  }

  // Process received message from weighbridge
  private processMessage(message: string): void {
    console.log('Weighbridge message:', message);
    
    // Parse weight data based on Mettler Toledo format
    // Format typically: S S     12.34 kg (stable weight with unit)
    // or: S I     12.34 kg (immediate/unstable weight)
    const weightMatch = message.match(/S\s+([SI])\s+([-\d.]+)\s+(\w+)/);
    
    if (weightMatch) {
      const stable = weightMatch[1] === 'S';
      const weight = parseFloat(weightMatch[2]);
      const unit = weightMatch[3];
      
      // Store latest reading
      this.lastReading = {
        weight,
        unit,
        stable,
        timestamp: new Date(),
        raw: message
      };
    }
  }

  private lastReading: WeightReading | null = null;

  // Send command to weighbridge
  private async sendCommand(command: string): Promise<void> {
    if (!this.writer) {
      throw new Error('Not connected to weighbridge');
    }

    try {
      const data = this.encoder.encode(command);
      await this.writer.write(data);
    } catch (error) {
      console.error('Error sending command to weighbridge:', error);
      throw error;
    }
  }

  // Get stable weight reading
  async getStableWeight(): Promise<WeightReading> {
    if (!this.isConnected) {
      throw new Error('Not connected to weighbridge');
    }

    // Send command to request stable weight
    await this.sendCommand(this.COMMANDS.READ_STABLE_WEIGHT);
    
    // Wait for response (with timeout)
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout waiting for weight reading'));
      }, 5000); // 5 second timeout

      const checkInterval = setInterval(() => {
        if (this.lastReading && this.lastReading.stable) {
          clearTimeout(timeout);
          clearInterval(checkInterval);
          resolve(this.lastReading);
        }
      }, 100); // Check every 100ms
    });
  }

  // Get immediate weight reading (may be unstable)
  async getImmediateWeight(): Promise<WeightReading> {
    if (!this.isConnected) {
      throw new Error('Not connected to weighbridge');
    }

    // Send command to request immediate weight
    await this.sendCommand(this.COMMANDS.READ_IMMEDIATE);
    
    // Wait for response (with timeout)
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout waiting for weight reading'));
      }, 3000); // 3 second timeout

      const checkInterval = setInterval(() => {
        if (this.lastReading) {
          clearTimeout(timeout);
          clearInterval(checkInterval);
          resolve(this.lastReading);
        }
      }, 100); // Check every 100ms
    });
  }

  // Zero the scale
  async zero(): Promise<void> {
    await this.sendCommand(this.COMMANDS.ZERO);
  }

  // Tare the scale
  async tare(): Promise<void> {
    await this.sendCommand(this.COMMANDS.TARE);
  }

  // Clear tare
  async clearTare(): Promise<void> {
    await this.sendCommand(this.COMMANDS.CLEAR_TARE);
  }

  // Get connection status
  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  // Get available ports (for listing previously connected devices)
  async getAvailablePorts(): Promise<SerialPort[]> {
    if (!this.isSupported()) {
      return [];
    }
    return await navigator.serial.getPorts();
  }

  // Get port information (vendor ID, product ID, etc.)
  async getPortInfo(port: SerialPort): Promise<SerialPortInfo> {
    return port.getInfo();
  }

  // Identify device type based on USB vendor/product IDs
  identifyDevice(info: SerialPortInfo): string {
    if (!info.usbVendorId || !info.usbProductId) {
      return 'Unknown Serial Device';
    }

    const vendorId = info.usbVendorId;
    const productId = info.usbProductId;

    // Common USB-to-Serial adapters
    const deviceMap: Record<string, string> = {
      '0x0403:0x6001': 'FTDI FT232 USB-Serial Adapter',
      '0x0403:0x6010': 'FTDI FT2232 USB-Serial Adapter',
      '0x0403:0x6011': 'FTDI FT4232 USB-Serial Adapter',
      '0x0403:0x6014': 'FTDI FT232H USB-Serial Adapter',
      '0x067B:0x2303': 'Prolific PL2303 USB-Serial Adapter',
      '0x10C4:0xEA60': 'Silicon Labs CP210x USB-Serial Adapter',
      '0x10C4:0xEA61': 'Silicon Labs CP210x USB-Serial Adapter',
      '0x1A86:0x7523': 'CH340 USB-Serial Adapter',
      '0x1A86:0x5523': 'CH341 USB-Serial Adapter',
      '0x0557:0x2008': 'ATEN USB-Serial Adapter',
      '0x0403:0xFA10': 'Mettler Toledo Scale Interface',
      '0x04B4:0x0008': 'Cypress USB-Serial Adapter',
      '0x04B4:0x5500': 'Cypress USB-Serial Adapter',
    };

    const key = `0x${vendorId.toString(16).toUpperCase().padStart(4, '0')}:0x${productId.toString(16).toUpperCase().padStart(4, '0')}`;
    
    if (deviceMap[key]) {
      return deviceMap[key];
    }

    // Check vendor-specific identification
    const vendorMap: Record<number, string> = {
      0x0403: 'FTDI Device',
      0x067B: 'Prolific Device',
      0x10C4: 'Silicon Labs Device',
      0x1A86: 'QinHeng Electronics Device',
      0x2341: 'Arduino',
      0x0483: 'STMicroelectronics Device',
      0x04D8: 'Microchip Device',
    };

    if (vendorMap[vendorId]) {
      return `${vendorMap[vendorId]} (${key})`;
    }

    return `USB Serial Device (${key})`;
  }

  // Test connection by sending a simple command
  async testConnection(): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      // Send immediate weight command and wait for response
      await this.sendCommand(this.COMMANDS.READ_IMMEDIATE);
      
      // Wait briefly for a response
      return new Promise((resolve) => {
        setTimeout(() => {
          // If we've received any data, consider it connected
          resolve(this.lastReading !== null);
        }, 1000);
      });
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  // Get current port info if connected
  getCurrentPortInfo(): SerialPortInfo | null {
    if (this.port) {
      return this.port.getInfo();
    }
    return null;
  }
}

// Export singleton instance
export const weighbridgeService = new WeighbridgeService();

// Export types
export type { WeightReading, WeighbridgeConfig };

// Export SerialPortInfo type for TypeScript
export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
}