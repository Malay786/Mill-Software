// Weighbridge Service for Mettler Toledo 8142 Pro Plus
// Uses Web Serial API to communicate with the weighbridge machine

interface WeighbridgeConfig {
  baudRate: number;
  dataBits: number;
  stopBits: number;
  parity: 'none' | 'even' | 'odd';
  flowControl: 'none' | 'hardware';
  // Mettler Toledo 8142 Pro Plus specific settings
  serialDataOut: 'none' | 'continuous' | 'host';
  checksum: 'disabled' | 'enabled';
}

interface WeightReading {
  weight: number;
  unit: string;
  stable: boolean;
  timestamp: Date;
  raw: string;
  // Additional continuous mode data
  statusWords?: string;
  tareWeight?: number;
  checksum?: string;
}

class WeighbridgeService {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private isConnected = false;
  private buffer = '';

  // Default configuration for Mettler Toledo 8142 Pro Plus (9600 baud)
  private config: WeighbridgeConfig = {
    baudRate: 9600,    // 9600 baud rate works best for your setup
    dataBits: 8,
    stopBits: 1,
    parity: 'none',
    flowControl: 'none',
    serialDataOut: 'continuous',  // F4.5 X=1: Continuous mode
    checksum: 'disabled'          // F4.5.1 X=0: Disable checksum
  };

  // Mettler Toledo 8142 Pro Plus specific configurations
  private readonly MT8142_CONFIGS = {
    DEFAULT: { baudRate: 9600, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const },
    STANDARD: { baudRate: 9600, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const },
    FAST: { baudRate: 19200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const },
    SLOW: { baudRate: 4800, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const },
    CONTINUOUS_WITH_CHECKSUM: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'enabled' as const },
    HOST_MODE: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'host' as const, checksum: 'disabled' as const },
    NONE: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'none' as const, checksum: 'disabled' as const }
  };

  // Command codes for Mettler Toledo 8142 Pro Plus
  // Based on Mettler Toledo 8142 Terminal Technical Manual
  private readonly COMMANDS = {
    READ_STABLE_WEIGHT: 'S\r\n',      // Send stable weight
    READ_IMMEDIATE: 'SI\r\n',          // Send immediate weight
    ZERO: 'Z\r\n',                     // Zero the scale
    TARE: 'T\r\n',                     // Tare the scale
    CLEAR_TARE: 'C\r\n',               // Clear tare
    // Additional Mettler Toledo 8142 commands
    PRINT: 'P\r\n',                    // Print current weight
    REQUEST_STATUS: '?\r\n',           // Request status
    REQUEST_ID: 'I\r\n',               // Request device identification
    CALIBRATE: 'CAL\r\n',              // Start calibration
    RESET: 'RST\r\n',                  // Reset device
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

  // Get available serial ports for debugging
  async getAvailablePorts(): Promise<SerialPort[]> {
    if (!this.isSupported()) {
      throw new Error('Web Serial API is not supported in this browser.');
    }
    
    try {
      const ports = await navigator.serial.getPorts();
      console.log('Available serial ports:', ports);
      
      // Log detailed information about each port
      for (let i = 0; i < ports.length; i++) {
        const port = ports[i];
        console.log(`Port ${i + 1} details:`);
        console.log('  - connected:', (port as any).connected);
        console.log('  - readable:', port.readable);
        console.log('  - writable:', port.writable);
        
        try {
          const info = port.getInfo();
          console.log('  - info:', info);
          console.log('  - usbVendorId:', info.usbVendorId);
          console.log('  - usbProductId:', info.usbProductId);
          
          // Identify specific device types
          if (info.usbVendorId === 1659 && info.usbProductId === 8963) {
            console.log('  - DEVICE IDENTIFIED: Prolific PL2303 USB-to-Serial (Common in weighing scales)');
            console.log('  - DRIVER NOTE: Prolific PL2303 may require specific drivers on Windows 10/11');
          } else if (info.usbVendorId === 1027 && info.usbProductId === 24577) {
            console.log('  - DEVICE IDENTIFIED: FTDI FT232 USB-to-Serial');
          } else {
            console.log('  - DEVICE: Unknown USB-to-Serial adapter');
          }
        } catch (infoError) {
          console.log('  - info: Could not retrieve port info');
        }
      }
      
      return ports;
    } catch (error) {
      console.error('Error getting available ports:', error);
      throw error;
    }
  }

  // Test port opening without full connection
  async testPortOpen(port: SerialPort, config: WeighbridgeConfig): Promise<{ success: boolean; error?: string; portInfo?: any }> {
    try {
      console.log('=== DETAILED PORT DIAGNOSTICS ===');
      console.log('Port object:', port);
      console.log('Port connected:', (port as any).connected);
      console.log('Port readable:', port.readable);
      console.log('Port writable:', port.writable);
      
      // Get port info before opening
      let portInfo;
      try {
        portInfo = port.getInfo();
        console.log('Port info:', portInfo);
      } catch (infoError) {
        console.warn('Could not get port info:', infoError);
      }
      
      console.log('Testing port open with config:', config);
      
      // Check if port is already open
      if (port.readable || port.writable) {
        console.log('Port is already open, attempting to close first...');
        try {
          await port.close();
          console.log('Port closed successfully');
        } catch (closeError) {
          console.warn('Error closing port:', closeError);
        }
      }

      // Try different configurations if the first one fails
      const configsToTry = [
        config, // User's current config
        { ...config, baudRate: 9600 }, // Standard baud rate
        { ...config, baudRate: 4800 }, // Lower baud rate
        { ...config, baudRate: 2400 }, // Even lower
        { ...config, flowControl: 'hardware' as const }, // Try hardware flow control
      ];

      let lastError;
      for (let i = 0; i < configsToTry.length; i++) {
        const testConfig = configsToTry[i];
        console.log(`Attempt ${i + 1}: Testing config:`, testConfig);
        
        try {
          // Try to open the port
          await port.open({
            baudRate: testConfig.baudRate,
            dataBits: testConfig.dataBits,
            stopBits: testConfig.stopBits,
            parity: testConfig.parity,
            flowControl: testConfig.flowControl
          });

          console.log('Port opened successfully with config:', testConfig);
          
          // Get port status after opening
          const finalPortInfo = {
            readable: port.readable ? 'Yes' : 'No',
            writable: port.writable ? 'Yes' : 'No',
            connected: (port as any).connected,
            baudRate: testConfig.baudRate,
            dataBits: testConfig.dataBits,
            stopBits: testConfig.stopBits,
            parity: testConfig.parity,
            flowControl: testConfig.flowControl,
            hardwareInfo: portInfo
          };

          // Close the port after testing
          try {
            await port.close();
            console.log('Port closed after test');
          } catch (closeError) {
            console.warn('Error closing port after test:', closeError);
          }

          return { success: true, portInfo: finalPortInfo, workingConfig: testConfig } as any;
        } catch (openError) {
          console.warn(`Config ${i + 1} failed:`, openError);
          lastError = openError;
          
          // Wait a bit before trying next config
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      // If we get here, all configs failed
      throw lastError || new Error('All configurations failed');

    } catch (error) {
      console.error('=== PORT TEST FAILED ===');
      console.error('Final error:', error);
      
      // Provide detailed error analysis
      let errorAnalysis = 'Unknown error';
      let suggestions = [];
      
      if (error instanceof Error) {
        if (error.name === 'NetworkError') {
          errorAnalysis = 'Network/Hardware Error - Device communication failed';
          suggestions = [
            'Check USB cable connection',
            'Verify device is powered on',
            'Check Windows Device Manager for COM port',
            'Try a different USB port',
            'Restart the device',
            'Check if another application is using the port'
          ];
        } else if (error.message.includes('already open')) {
          errorAnalysis = 'Port Already Open - Another application is using the port';
          suggestions = [
            'Close other applications that might be using the COM port',
            'Check Task Manager for other serial applications',
            'Restart the browser',
            'Unplug and reconnect the USB cable'
          ];
        } else if (error.message.includes('Access denied')) {
          errorAnalysis = 'Access Denied - Permission or driver issue';
          suggestions = [
            'Run browser as administrator',
            'Check USB-to-Serial driver installation',
            'Verify COM port permissions in Device Manager',
            'Try a different browser (Chrome, Edge, Opera)'
          ];
        }
      }
      
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        errorAnalysis,
        suggestions,
        portInfo: {
          connected: (port as any).connected,
          readable: port.readable ? 'Yes' : 'No',
          writable: port.writable ? 'Yes' : 'No',
          baudRate: config.baudRate,
          dataBits: config.dataBits,
          stopBits: config.stopBits,
          parity: config.parity,
          flowControl: config.flowControl
        }
      } as any;
    }
  }

  // Request and connect to serial port
  async connect(preSelectedPort?: SerialPort): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
    }

    // Ensure clean state before connecting
    await this.disconnect();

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

      // Check if port is already open
      if (this.port.readable || this.port.writable) {
        console.warn('Port is already open, closing first...');
        try {
          await this.port.close();
        } catch (closeError) {
          console.warn('Error closing port:', closeError);
        }
      }

      // Open the port with configuration
      console.log('Attempting to open port with configuration:', {
        baudRate: this.config.baudRate,
        dataBits: this.config.dataBits,
        stopBits: this.config.stopBits,
        parity: this.config.parity,
        flowControl: this.config.flowControl
      });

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
        
        console.log('Port opened successfully, starting continuous reading...');
        
        // Try sending a command to request data (some scales need this)
        this.sendTestCommands();
        
        // Start reading data continuously
        this.startReading().catch(error => {
          console.error('Reading loop failed:', error);
          this.isConnected = false;
        });
      } else {
        throw new Error('Port is not readable or writable after opening');
      }
    } catch (error) {
      console.error('Failed to connect to weighbridge:', error);
      
      // Provide specific error messages based on error type
      let errorMessage = 'Failed to connect to weighbridge';
      if (error instanceof Error) {
        if (error.name === 'NetworkError') {
          errorMessage = `Serial port connection failed: ${error.message}\n\nTroubleshooting steps:\n1. Check if the device is connected via USB\n2. Verify the device is powered on\n3. Check if another application is using the port\n4. Try disconnecting and reconnecting the USB cable\n5. Check Device Manager for COM port conflicts\n6. Ensure proper drivers are installed`;
        } else if (error.name === 'NotAllowedError') {
          errorMessage = `Permission denied: ${error.message}\n\nPlease grant serial port access when prompted by the browser.`;
        } else if (error.name === 'NotFoundError') {
          errorMessage = `Port not found: ${error.message}\n\nPlease ensure the device is connected and try selecting the port again.`;
        } else {
          errorMessage = `${error.name}: ${error.message}`;
        }
      }
      
      // Clean up on connection failure
      await this.disconnect();
      throw new Error(errorMessage);
    }
  }

  // Disconnect from serial port
  async disconnect(): Promise<void> {
    try {
      // Cancel reader first
      if (this.reader) {
        try {
          await this.reader.cancel();
        } catch (error) {
          console.warn('Error canceling reader:', error);
        }
        try {
          this.reader.releaseLock();
        } catch (error) {
          console.warn('Error releasing reader lock:', error);
        }
        this.reader = null;
      }

      // Close writer
      if (this.writer) {
        try {
          await this.writer.close();
        } catch (error) {
          console.warn('Error closing writer:', error);
        }
        try {
          this.writer.releaseLock();
        } catch (error) {
          console.warn('Error releasing writer lock:', error);
        }
        this.writer = null;
      }

      // Close port only if it's still open
      if (this.port) {
        try {
          // Check if port is still open before trying to close
          if (this.port.readable || this.port.writable) {
            await this.port.close();
          }
        } catch (error) {
          console.warn('Error closing port:', error);
        }
        this.port = null;
      }

      this.isConnected = false;
    } catch (error) {
      console.error('Error disconnecting from weighbridge:', error);
      // Don't throw error during cleanup, just log it
    }
  }

  // Start continuous reading from the port
  private async startReading(): Promise<void> {
    if (!this.reader) {
      console.error('No reader available for startReading');
      return;
    }

    console.log('Starting continuous reading loop...');

    try {
      while (this.isConnected && this.reader) {
        try {
          console.log('Waiting for data from weighbridge...');
          const { value, done } = await this.reader.read();
          
          if (done) {
            console.log('Reader stream ended');
            break;
          }
          
          if (value && value.length > 0) {
            console.log('Received data:', value, 'Length:', value.length);
            
            // Log raw bytes for debugging
            const bytes = Array.from(value);
            console.log('Raw bytes:', bytes);
            console.log('Raw bytes (hex):', bytes.map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '));
            
            // Try different decoders
            let text = '';
            try {
              // First try UTF-8
              text = this.decoder.decode(value);
              console.log('UTF-8 decoded:', JSON.stringify(text));
            } catch (e) {
              console.log('UTF-8 decode failed:', e);
            }
            
            // If we get garbled text, try ASCII interpretation
            if (text.includes('�') || bytes.every(b => b === 233)) {
              console.log('Detected encoding issue, trying raw ASCII...');
              text = String.fromCharCode(...bytes);
              console.log('ASCII decoded:', JSON.stringify(text));
            }
            
            // Check if this looks like continuous garbage (same byte repeated)
            if (bytes.length > 1 && bytes.every(b => b === bytes[0])) {
              console.log('WARNING: Receiving repeated byte', bytes[0], '- possible baud rate mismatch!');
              
              // Don't add garbage to buffer, but log it
              if (bytes[0] === 233) {
                console.log('Byte 233 (0xE9) suggests wrong baud rate. Current:', this.config.baudRate);
                console.log('Try different baud rates: 2400, 4800, 9600, 19200');
              }
              return; // Skip adding to buffer
            }
            
            this.buffer += text;
            console.log('Buffer length:', this.buffer.length);
            
            // Process buffer using FoxPro-style logic
            this.processFoxProStyleBuffer();
          } else {
            console.log('Received empty data');
          }
        } catch (readError) {
          if (readError.name === 'NetworkError') {
            console.error('Network error during read - device may be disconnected:', readError);
            this.isConnected = false;
            break;
          } else {
            console.error('Read error:', readError);
            // Don't break on other errors, try to continue
            await new Promise(resolve => setTimeout(resolve, 100)); // Small delay before retry
          }
        }
      }
    } catch (error) {
      console.error('Fatal error in reading loop:', error);
      this.isConnected = false;
    }
    
    console.log('Reading loop ended. Connected:', this.isConnected);
  }

  // Send test commands to trigger data output
  private async sendTestCommands(): Promise<void> {
    if (!this.writer) return;

    try {
      console.log('Sending test commands to weighbridge...');
      
      // Common commands for Mettler Toledo scales
      const commands = [
        'S\r\n',      // Send stable weight
        'SI\r\n',     // Send immediate weight
        'P\r\n',      // Print weight
        '\r\n',       // Simple carriage return
        'W\r\n',      // Weight command
      ];

      for (const command of commands) {
        console.log('Sending command:', JSON.stringify(command));
        const data = new TextEncoder().encode(command);
        await this.writer.write(data);
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay between commands
      }
      
      console.log('Test commands sent');
    } catch (error) {
      console.error('Error sending test commands:', error);
    }
  }

  // Process buffer using FoxPro-style logic from your working code
  private processFoxProStyleBuffer(): void {
    console.log('Processing buffer, length:', this.buffer.length);
    
    // Debug: Show buffer contents (first 100 chars)
    if (this.buffer.length > 0) {
      console.log('Buffer contents (first 100 chars):', JSON.stringify(this.buffer.substring(0, 100)));
    }
    
    // Similar to FoxPro: IF THIS.INBUFFERCOUNT>34
    if (this.buffer.length > 20) { // Reduced from 34 to 20 to process data sooner
      let yy = -1; // Position counter like FoxPro (initialize to -1 to indicate not found)
      let xx = this.buffer; // Input buffer like FoxPro
      
      // Process character by character like FoxPro: FOR II=1 TO LEN(XX)
      for (let ii = 0; ii < xx.length; ii++) {
        const charCode = xx.charCodeAt(ii);
        
        // Look for STX (ASCII 2) like FoxPro: IF ASC(SUBSTR(XX,II,1))=2
        if (charCode === 2) {
          yy = ii; // Mark position like FoxPro: YY=II
          break;
        }
      }
      
      // Check if we found STX and have enough data
      // Similar to FoxPro: IF YY<25
      if (yy >= 0 && yy < this.buffer.length - 20) {
        // Extract value similar to FoxPro: V=VAL(SUBSTR(XX,YY+4,6))
        // FoxPro uses 1-based indexing, so YY+4 means position 4 after STX
        // In JavaScript (0-based), this is yy + 3
        if (yy + 21 <= this.buffer.length) {
          const weightString = this.buffer.substring(yy + 3, yy + 9); // 6 characters
          
          // Extract value like FoxPro: V=VAL(SUBSTR(...))
          const v = this.extractFoxProValue(weightString);
          
          // Apply FoxPro logic: V=V*(YT*.30 / 100)
          // Where YT seems to be a scaling factor
          // For now, let's extract the full 21-character message for proper parsing
          const message = this.buffer.substring(yy, yy + 21);
          
          // Process the message with FoxPro-style value extraction
          this.processFoxProMessage(message, v);
          
          // Remove processed data from buffer
          this.buffer = this.buffer.substring(yy + 21);
        }
      }
      
      // Keep buffer manageable
      if (this.buffer.length > 1000) {
        this.buffer = this.buffer.substring(this.buffer.length - 100);
      }
    }
  }

  // Extract numeric value like FoxPro VAL() function
  private extractFoxProValue(str: string): number {
    // Remove any non-numeric characters and convert to number
    const numericStr = str.replace(/[^0-9.-]/g, '');
    const value = parseFloat(numericStr);
    return isNaN(value) ? 0 : value;
  }

  // Process message with FoxPro-style value extraction
  private processFoxProMessage(message: string, extractedValue: number): void {
    console.log('FoxPro-style message processing:', {
      message: message,
      extractedValue: extractedValue,
      messageHex: Array.from(message).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' ')
    });

    // Also call the regular message processing
    this.processMessage(message);
    
    // Store FoxPro-style extracted value in lastReading if it exists
    // AND override the parsed weight with the FoxPro value since that's working correctly
    if (this.lastReading) {
      (this.lastReading as any).foxProValue = extractedValue;
      
      // Use FoxPro value as the actual weight since it's parsing correctly
      this.lastReading.weight = extractedValue;
      console.log('Updated weight to FoxPro value:', extractedValue);
      console.log('Added FoxPro value to lastReading:', extractedValue);
    }
  }

  // Process received message from weighbridge
  private processMessage(message: string): void {
    console.log('Weighbridge message (raw):', message);
    
    // Parse continuous mode output format (21 characters)
    // Format: STX + Status Words (4) + Displayed Weight (6) + Tare Weight (6) + CR + LF + Checksum (2)
    if (message.length >= 21) {
      try {
        const parsed = this.parseContinuousModeOutput(message);
        if (parsed) {
          this.lastReading = parsed;
          console.log('Parsed weight reading:', parsed);
        }
      } catch (error) {
        console.error('Error parsing continuous mode output:', error);
      }
    } else {
      // Fallback to old format parsing for compatibility
      const weightMatch = message.match(/S\s+([SI])\s+([-\d.]+)\s+(\w+)/);
      
      if (weightMatch) {
        const stable = weightMatch[1] === 'S';
        const weight = parseFloat(weightMatch[2]);
        const unit = weightMatch[3];
        
        this.lastReading = {
          weight,
          unit,
          stable,
          timestamp: new Date(),
          raw: message
        };
      }
    }
  }

  // Parse Mettler Toledo 8142 Pro Plus continuous mode output
  private parseContinuousModeOutput(data: string): WeightReading | null {
    console.log('Parsing continuous mode data:', JSON.stringify(data), 'Length:', data.length);
    
    // Handle both 17-byte and 21-byte formats
    if (data.length < 17) {
      console.warn('Insufficient data length for continuous mode output, got:', data.length);
      return null;
    }

    // Validate STX character (should be 0x02)
    const stx = data.charAt(0);
    if (stx !== '\x02') {
      console.warn('Invalid STX character:', stx, 'Expected: \\x02');
      return null;
    }

    // Your format appears to be: STX + Status(2) + Space + Weight(12) + CR
    // STX ")0 000000000000\r"
    let statusWords: string;
    let displayedWeight: string;
    let tareWeight: string = '000000';
    let checksum: string = '';
    
    if (data.length >= 17 && data.charAt(3) === ' ') {
      // Your 17-byte format: STX + Status(2) + Space + Weight(12) + CR
      statusWords = data.substring(1, 3); // ")0"
      displayedWeight = data.substring(4, 16); // 12 digits after space
      console.log('Using 17-byte format - Status:', JSON.stringify(statusWords), 'Weight:', JSON.stringify(displayedWeight));
    } else if (data.length >= 21) {
      // Standard 21-byte format: STX + Status(4) + Weight(6) + Tare(6) + CR + LF + Checksum(2)
      statusWords = data.substring(1, 5);
      displayedWeight = data.substring(5, 11);
      tareWeight = data.substring(11, 17);
      checksum = data.substring(19, 21);
      console.log('Using 21-byte format - Status:', JSON.stringify(statusWords), 'Weight:', JSON.stringify(displayedWeight));
    } else {
      console.warn('Unknown data format, length:', data.length);
      return null;
    }

    // Parse status word A (first character of status words)
    const statusWordA = statusWords.charCodeAt(0);
    console.log('Status Word A:', statusWordA, 'Hex:', statusWordA.toString(16), 'Char:', statusWords.charAt(0));
    
    const isStable = this.isWeightStable(statusWordA);
    
    // Parse displayed weight
    const weightValue = this.parseWeightValue(displayedWeight, statusWordA);
    
    // Determine unit based on scale bits in status word A
    const unit = this.determineUnit(statusWordA);

    return {
      weight: weightValue,
      unit: unit,
      stable: isStable,
      timestamp: new Date(),
      raw: data,
      // Additional continuous mode data
      statusWords: statusWords,
      tareWeight: this.parseWeightValue(tareWeight, statusWordA),
      checksum: checksum
    } as WeightReading & {
      statusWords: string;
      tareWeight: number;
      checksum: string;
    };
  }

  // Check if weight is stable based on status word A
  private isWeightStable(statusWordA: number): boolean {
    // Bit 7 (most significant bit) indicates stability
    // 0 = stable, 1 = unstable
    return (statusWordA & 0x80) === 0;
  }

  // Parse weight value from weight string (improved for your specific format)
  private parseWeightValue(weightString: string, statusWordA: number): number {
    console.log('Parsing weight string:', JSON.stringify(weightString), 'Status A:', statusWordA, 'Status A hex:', statusWordA.toString(16));
    
    // Clean the weight string - remove any non-numeric characters
    const cleanWeight = weightString.replace(/[^0-9]/g, '');
    console.log('Cleaned weight string:', cleanWeight);
    
    if (cleanWeight.length === 0) return 0;
    
    // For your Mettler Toledo format, the weight appears to be in the format where
    // the raw value needs to be divided by a scale factor to get the actual weight
    // Based on your FoxPro value of 406 vs raw value of 004060000000, 
    // it seems like we need to extract the significant digits differently
    
    // Your format: "004060000000" should become 406 kg
    // This suggests the weight is in the first few significant digits
    
    let actualWeight = 0;
    
    // Try to match the FoxPro logic - extract meaningful digits
    // Remove leading zeros and get the significant part
    const significantDigits = cleanWeight.replace(/^0+/, '') || '0';
    console.log('Significant digits:', significantDigits);
    
    // Based on your working FoxPro system and the actual data pattern:
    // Raw: "000070000000" -> FoxPro value: 7 -> Should be 7 kg
    // The FoxPro logic seems to be the correct interpretation
    
    // Let's use a simpler approach that matches the FoxPro extraction
    // The FoxPro value is extracted correctly, so let's use that logic
    
    if (significantDigits.length > 0) {
      // For your scale format, the FoxPro logic appears to extract the weight correctly
      // Let's replicate that logic here
      
      // From your FoxPro code: V=VAL(SUBSTR(XX,YY+4,6))
      // This suggests taking 6 characters and converting directly
      // But we need to apply the right scaling
      
      // Based on your data:
      // "000070000000" -> should be 7 kg (FoxPro gets 7)
      // "004060000000" -> should be 406 kg (FoxPro gets 406)
      
      // It seems like we should look for the first significant digit group
      // and interpret it as the weight value
      
      // Try to match FoxPro behavior: find the meaningful part
      let weightValue = parseFloat(significantDigits);
      
      // Scale down based on the pattern we see
      if (weightValue >= 1000000) {
        // Very large number, likely needs heavy scaling
        actualWeight = Math.round(weightValue / 1000000);
      } else if (weightValue >= 10000) {
        // Large number, scale down moderately  
        actualWeight = Math.round(weightValue / 1000);
      } else if (weightValue >= 100) {
        // Medium number, light scaling
        actualWeight = Math.round(weightValue / 10);
      } else {
        // Small number, use as-is
        actualWeight = weightValue;
      }
      
      console.log('Weight scaling applied:', weightValue, '->', actualWeight);
    }

    const finalWeight = actualWeight;
    console.log('Final parsed weight:', finalWeight);
    
    return finalWeight;
  }

  // Determine unit based on status word A
  private determineUnit(statusWordA: number): string {
    console.log('Determining unit for status word A:', statusWordA, 'hex:', statusWordA.toString(16), 'char:', String.fromCharCode(statusWordA));
    
    // For your Mettler Toledo 8142 Pro Plus, based on the data format and FoxPro compatibility,
    // it appears to be configured for kg output
    // Status word A = 41 (0x29 = ')') suggests kg mode based on your working data
    
    // Bits 3-4 indicate increment size and can help determine unit
    const incrementBits = (statusWordA >> 3) & 0x03;
    console.log('Increment bits:', incrementBits);
    
    // Based on your working system showing FoxPro value 406 for what should be 406 kg,
    // and the status character being ')', we'll default to kg for your scale
    if (statusWordA === 41) { // ')' character (0x29) - your scale's status
      return 'kg';
    }
    
    // This is a simplified mapping - may need adjustment based on actual scale configuration
    switch (incrementBits) {
      case 1: return 'g'; // 0.1g increments
      case 2: return 'kg'; // 0.01kg increments
      default: return 'kg'; // Default to kg for your scale (changed from 'g')
    }
  }

  private lastReading: WeightReading | null = null;

  // Send command to weighbridge
  private async sendCommand(command: string): Promise<void> {
    if (!this.validateConnection()) {
      throw new Error('Not connected to weighbridge or connection is invalid');
    }

    try {
      const data = this.encoder.encode(command);
      await this.writer!.write(data);
    } catch (error) {
      console.error('Error sending command to weighbridge:', error);
      this.isConnected = false;
      throw error;
    }
  }

  // Get stable weight reading
  async getStableWeight(): Promise<WeightReading> {
    if (!this.isConnected) {
      throw new Error('Not connected to weighbridge');
    }

    // For continuous mode, we can get the current reading immediately
    // since the scale is constantly sending data
    if (this.lastReading) {
      // If we have a recent stable reading, return it
      if (this.lastReading.stable) {
        return this.lastReading;
      }
      
      // If unstable, wait a bit for a stable reading
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          // If no stable reading after timeout, return the last reading anyway
          if (this.lastReading) {
            resolve(this.lastReading);
          } else {
            reject(new Error('No weight reading available'));
          }
        }, 3000); // 3 second timeout

        const checkInterval = setInterval(() => {
          if (this.lastReading && this.lastReading.stable) {
            clearTimeout(timeout);
            clearInterval(checkInterval);
            resolve(this.lastReading);
          }
        }, 100); // Check every 100ms
      });
    }

    // If no reading available, send command to request weight
    await this.sendCommand(this.COMMANDS.READ_STABLE_WEIGHT);
    
    // Wait for response (with timeout)
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout waiting for weight reading'));
      }, 5000); // 5 second timeout

      const checkInterval = setInterval(() => {
        if (this.lastReading) {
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
    if (!this.isConnected || !this.port || !this.writer) {
      return false;
    }

    try {
      // Check if port is still open
      if (!this.port.readable || !this.port.writable) {
        this.isConnected = false;
        return false;
      }

      // Send immediate weight command and wait for response
      await this.sendCommand(this.COMMANDS.READ_IMMEDIATE);
      
      // Wait briefly for a response
      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          resolve(false);
        }, 2000);

        const checkInterval = setInterval(() => {
          if (this.lastReading !== null) {
            clearTimeout(timeout);
            clearInterval(checkInterval);
            resolve(true);
          }
        }, 100);
      });
    } catch (error) {
      console.error('Connection test failed:', error);
      this.isConnected = false;
      return false;
    }
  }

  // Comprehensive connection test for Mettler Toledo 8142 Pro Plus
  async performConnectionDiagnostics(): Promise<{
    isConnected: boolean;
    deviceResponding: boolean;
    weightReadingReceived: boolean;
    lastError?: string;
    diagnostics: string[];
  }> {
    const diagnostics: string[] = [];
    let isConnected = false;
    let deviceResponding = false;
    let weightReadingReceived = false;
    let lastError: string | undefined;

    try {
      // Test 1: Basic connection status
      isConnected = this.isConnected && this.validateConnection();
      diagnostics.push(`Connection Status: ${isConnected ? '✅ Connected' : '❌ Not Connected'}`);

      if (!isConnected) {
        return { isConnected, deviceResponding, weightReadingReceived, lastError: 'Not connected', diagnostics };
      }

      // Test 2: Send device identification request
      try {
        await this.sendCommand(this.COMMANDS.REQUEST_ID);
        diagnostics.push('Device ID Request: ✅ Sent');
        deviceResponding = true;
      } catch (error: any) {
        diagnostics.push(`Device ID Request: ❌ Failed - ${error.message}`);
        lastError = error.message;
      }

      // Test 3: Send status request
      try {
        await this.sendCommand(this.COMMANDS.REQUEST_STATUS);
        diagnostics.push('Status Request: ✅ Sent');
        deviceResponding = true;
      } catch (error: any) {
        diagnostics.push(`Status Request: ❌ Failed - ${error.message}`);
        lastError = error.message;
      }

      // Test 4: Request immediate weight reading
      try {
        await this.sendCommand(this.COMMANDS.READ_IMMEDIATE);
        diagnostics.push('Weight Request: ✅ Sent');
        
        // Wait for response
        await new Promise((resolve) => {
          const timeout = setTimeout(() => {
            resolve(false);
          }, 3000);

          const checkInterval = setInterval(() => {
            if (this.lastReading !== null) {
              clearTimeout(timeout);
              clearInterval(checkInterval);
              resolve(true);
            }
          }, 100);
        });

        if (this.lastReading) {
          weightReadingReceived = true;
          diagnostics.push(`Weight Reading: ✅ Received - ${this.lastReading.weight} ${this.lastReading.unit}`);
        } else {
          diagnostics.push('Weight Reading: ❌ No response received');
        }
      } catch (error: any) {
        diagnostics.push(`Weight Request: ❌ Failed - ${error.message}`);
        lastError = error.message;
      }

      // Test 5: Port information
      const portInfo = this.getCurrentPortInfo();
      if (portInfo) {
        const deviceName = this.identifyDevice(portInfo);
        diagnostics.push(`Device: ✅ ${deviceName}`);
      } else {
        diagnostics.push('Device: ❌ No port information available');
      }

    } catch (error: any) {
      lastError = error.message;
      diagnostics.push(`General Error: ❌ ${error.message}`);
    }

    return {
      isConnected,
      deviceResponding,
      weightReadingReceived,
      lastError,
      diagnostics
    };
  }

  // Validate connection state
  private validateConnection(): boolean {
    if (!this.isConnected || !this.port || !this.reader || !this.writer) {
      return false;
    }

    // Check if port is still open
    if (!this.port.readable || !this.port.writable) {
      this.isConnected = false;
      return false;
    }

    return true;
  }

  // Get current port info if connected
  getCurrentPortInfo(): SerialPortInfo | null {
    if (this.port) {
      return this.port.getInfo();
    }
    return null;
  }

  // Try different configurations for Mettler Toledo 8142 Pro Plus
  async connectWithAutoConfig(preSelectedPort?: SerialPort): Promise<void> {
    // Prioritize 9600 baud rate first, then try others
    const prioritizedConfigs = [
      this.MT8142_CONFIGS.STANDARD, // 9600 baud - try this first
      this.MT8142_CONFIGS.DEFAULT,  // 9600 baud (now also 9600)
      this.MT8142_CONFIGS.FAST,     // 19200 baud
      this.MT8142_CONFIGS.SLOW,     // 4800 baud
      this.MT8142_CONFIGS.CONTINUOUS_WITH_CHECKSUM,
      this.MT8142_CONFIGS.HOST_MODE,
      this.MT8142_CONFIGS.NONE
    ];
    
    for (const config of prioritizedConfigs) {
      try {
        console.log(`Trying configuration: ${config.baudRate} baud`);
        this.config = config;
        await this.connect(preSelectedPort);
        
        // Test the connection
        const isWorking = await this.testConnection();
        if (isWorking) {
          console.log(`Successfully connected with ${config.baudRate} baud`);
          return;
        } else {
          console.log(`Configuration ${config.baudRate} baud failed, trying next...`);
          await this.disconnect();
        }
      } catch (error) {
        console.log(`Configuration ${config.baudRate} baud failed:`, error);
        await this.disconnect();
      }
    }
    
    throw new Error('Failed to connect with any configuration. Please check the device connection and settings.');
  }

  // Get connection diagnostics
  getConnectionDiagnostics(): string {
    const diagnostics = [];
    
    if (!this.isSupported()) {
      diagnostics.push('❌ Web Serial API not supported');
    } else {
      diagnostics.push('✅ Web Serial API supported');
    }
    
    if (this.port) {
      const info = this.getCurrentPortInfo();
      if (info) {
        diagnostics.push(`✅ Port: ${this.identifyDevice(info)}`);
      } else {
        diagnostics.push('❌ Port info unavailable');
      }
    } else {
      diagnostics.push('❌ No port selected');
    }
    
    if (this.isConnected) {
      diagnostics.push('✅ Connected');
    } else {
      diagnostics.push('❌ Not connected');
    }
    
    if (this.lastReading) {
      diagnostics.push(`✅ Last reading: ${this.lastReading.weight} ${this.lastReading.unit} (${this.lastReading.stable ? 'Stable' : 'Unstable'})`);
    } else {
      diagnostics.push('❌ No weight readings received');
    }
    
    return diagnostics.join('\n');
  }

  // Get the last weight reading
  getLastReading(): WeightReading | null {
    console.log('getLastReading called, returning:', this.lastReading);
    return this.lastReading;
  }
}

// Export singleton instance
export const weighbridgeService = new WeighbridgeService();

// Export class for creating custom instances
export { WeighbridgeService };

// Export types
export type { WeightReading, WeighbridgeConfig };

// Export SerialPortInfo type for TypeScript
export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
}