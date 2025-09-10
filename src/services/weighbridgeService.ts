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
  async connect(): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
    }

    try {
      // Request port access from user
      this.port = await navigator.serial.requestPort({
        filters: [] // Can add filters for specific USB vendor/product IDs if known
      });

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
}

// Export singleton instance
export const weighbridgeService = new WeighbridgeService();

// Export types
export type { WeightReading, WeighbridgeConfig };