import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2, CheckCircle, CheckCircle2, XCircle, AlertCircle, Wifi, WifiOff, Settings } from 'lucide-react';
import { weighbridgeService, WeighbridgeService, WeighbridgeConfig } from '@/services/weighbridgeService';

interface ConnectionTestResult {
  isConnected: boolean;
  deviceResponding: boolean;
  weightReadingReceived: boolean;
  lastError?: string;
  diagnostics: string[];
}

export function WeighbridgeConnectionTest() {
  const [isRunning, setIsRunning] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [availablePorts, setAvailablePorts] = useState<SerialPort[]>([]);
  const [portTestResult, setPortTestResult] = useState<any>(null);
  
  // Configuration state for testing
  const [config, setConfig] = useState<WeighbridgeConfig>({
    baudRate: 9600,
    dataBits: 8,
    stopBits: 1,
    parity: 'none',
    flowControl: 'none',
    serialDataOut: 'continuous',
    checksum: 'disabled'
  });

  // Predefined configurations for quick testing
  const predefinedConfigs = [
    { name: 'Mettler Toledo Default (1200)', value: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
    { name: 'Mettler Toledo Standard (9600)', value: { baudRate: 9600, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
    { name: 'Mettler Toledo Fast (19200)', value: { baudRate: 19200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
    { name: 'Mettler Toledo Slow (4800)', value: { baudRate: 4800, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
    { name: 'Continuous with Checksum (1200)', value: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'enabled' as const } },
    { name: 'Host Mode (1200)', value: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'host' as const, checksum: 'disabled' as const } },
    { name: 'No Serial Output (1200)', value: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'none' as const, checksum: 'disabled' as const } },
    { name: 'Custom Configuration', value: config }
  ];

  const runConnectionTest = async () => {
    setIsRunning(true);
    setTestResult(null);

    try {
      // Perform comprehensive diagnostics
      const result = await weighbridgeService.performConnectionDiagnostics();
      setTestResult(result);
      setIsConnected(result.isConnected);
    } catch (error: any) {
      setTestResult({
        isConnected: false,
        deviceResponding: false,
        weightReadingReceived: false,
        lastError: error.message,
        diagnostics: [`Test Error: ❌ ${error.message}`]
      });
      setIsConnected(false);
    } finally {
      setIsRunning(false);
    }
  };

  const connectToWeighbridge = async () => {
    try {
      // Create a new service instance with custom config for testing
      const testService = new WeighbridgeService(config);
      await testService.connect();
      setIsConnected(true);
      // Run test after connection
      await runConnectionTest();
    } catch (error: any) {
      console.error('Connection failed:', error);
    }
  };

  const applyPredefinedConfig = (configName: string) => {
    const selectedConfig = predefinedConfigs.find(c => c.name === configName);
    if (selectedConfig && selectedConfig.name !== 'Custom Configuration') {
      setConfig(selectedConfig.value);
    }
  };

  const checkAvailablePorts = async () => {
    setIsRunning(true);
    try {
      const ports = await weighbridgeService.getAvailablePorts();
      setAvailablePorts(ports);
      console.log('Available ports:', ports);
    } catch (error: any) {
      console.error('Error getting available ports:', error);
      setTestResult({
        isConnected: false,
        deviceResponding: false,
        weightReadingReceived: false,
        lastError: error.message,
        diagnostics: [`Failed to get available ports: ${error.message}`],
      });
    } finally {
      setIsRunning(false);
    }
  };

  const testDirectConnection = async () => {
    setIsRunning(true);
    setPortTestResult(null);
    try {
      // First get available ports
      const ports = await weighbridgeService.getAvailablePorts();
      console.log('Available ports for testing:', ports);
      
      if (ports.length === 0) {
        setPortTestResult({
          success: false,
          error: 'No serial ports found. Please connect your device and try again.',
          ports: []
        });
        return;
      }

      // Test each port with current configuration
      const testResults = [];
      for (const port of ports) {
        console.log('Testing port:', port);
        const result = await weighbridgeService.testPortOpen(port, config);
        testResults.push({
          port: port,
          result: result
        });
      }

      setPortTestResult({
        success: testResults.some(r => r.result.success),
        results: testResults,
        ports: ports
      });

    } catch (error: any) {
      console.error('Direct connection test failed:', error);
      setPortTestResult({
        success: false,
        error: error.message,
        results: [],
        ports: []
      });
    } finally {
      setIsRunning(false);
    }
  };

  const testAllConfigurations = async () => {
    setIsRunning(true);
    setTestResult(null);

    const testConfigs = [
      { name: 'Mettler Toledo Default (1200)', config: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
      { name: 'Mettler Toledo Standard (9600)', config: { baudRate: 9600, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
      { name: 'Mettler Toledo Fast (19200)', config: { baudRate: 19200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
      { name: 'Mettler Toledo Slow (4800)', config: { baudRate: 4800, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'disabled' as const } },
      { name: 'Continuous with Checksum (1200)', config: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'continuous' as const, checksum: 'enabled' as const } },
      { name: 'Host Mode (1200)', config: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'host' as const, checksum: 'disabled' as const } },
      { name: 'No Serial Output (1200)', config: { baudRate: 1200, dataBits: 8, stopBits: 1, parity: 'none' as const, flowControl: 'none' as const, serialDataOut: 'none' as const, checksum: 'disabled' as const } },
    ];

    const results = [];

    for (const testConfig of testConfigs) {
      try {
        console.log(`Testing configuration: ${testConfig.name}`);
        const testService = new WeighbridgeService(testConfig.config);
        await testService.connect();
        
        // Test if connection works
        const isWorking = await testService.testConnection();
        
        results.push({
          name: testConfig.name,
          config: testConfig.config,
          success: isWorking,
          error: null
        });

        if (isWorking) {
          // Found working configuration
          setConfig(testConfig.config);
          setIsConnected(true);
          break;
        }

        await testService.disconnect();
      } catch (error: any) {
        results.push({
          name: testConfig.name,
          config: testConfig.config,
          success: false,
          error: error.message
        });
        console.log(`Configuration ${testConfig.name} failed:`, error.message);
      }
    }

    // Show results
    const successfulConfig = results.find(r => r.success);
    if (successfulConfig) {
      setTestResult({
        isConnected: true,
        deviceResponding: true,
        weightReadingReceived: true,
        diagnostics: [
          `✅ Found working configuration: ${successfulConfig.name}`,
          `Baud Rate: ${successfulConfig.config.baudRate}`,
          `Data Bits: ${successfulConfig.config.dataBits}`,
          `Stop Bits: ${successfulConfig.config.stopBits}`,
          `Parity: ${successfulConfig.config.parity}`,
          `Flow Control: ${successfulConfig.config.flowControl}`,
          '',
          'All tested configurations:',
          ...results.map(r => `${r.success ? '✅' : '❌'} ${r.name}${r.error ? ` - ${r.error}` : ''}`)
        ]
      });
    } else {
      setTestResult({
        isConnected: false,
        deviceResponding: false,
        weightReadingReceived: false,
        lastError: 'No working configuration found',
        diagnostics: [
          '❌ No working configuration found',
          '',
          'Tested configurations:',
          ...results.map(r => `${r.success ? '✅' : '❌'} ${r.name}${r.error ? ` - ${r.error}` : ''}`)
        ]
      });
    }

    setIsRunning(false);
  };

  const disconnectFromWeighbridge = async () => {
    try {
      await weighbridgeService.disconnect();
      setIsConnected(false);
      setTestResult(null);
    } catch (error: any) {
      console.error('Disconnection failed:', error);
    }
  };

  const getStatusIcon = () => {
    if (isRunning) return <Loader2 className="h-4 w-4 animate-spin" />;
    if (isConnected) return <Wifi className="h-4 w-4 text-green-500" />;
    return <WifiOff className="h-4 w-4 text-red-500" />;
  };

  const getTestResultIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <XCircle className="h-4 w-4 text-red-500" />
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon()}
            Mettler Toledo 8142 Pro Plus Connection Test
          </CardTitle>
          <CardDescription>
            Test and diagnose the connection to your Mettler Toledo 8142 Pro Plus weighing machine
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Configuration Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Serial Communication Settings</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConfig(!showConfig)}
              >
                <Settings className="mr-2 h-4 w-4" />
                {showConfig ? 'Hide' : 'Show'} Configuration
              </Button>
            </div>

            {showConfig && (
              <Card className="bg-gray-50">
                <CardContent className="pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Predefined Configurations */}
                    <div className="space-y-2">
                      <Label htmlFor="preset-config">Quick Presets</Label>
                      <Select onValueChange={applyPredefinedConfig}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select preset configuration" />
                        </SelectTrigger>
                        <SelectContent>
                          {predefinedConfigs.map((preset) => (
                            <SelectItem key={preset.name} value={preset.name}>
                              {preset.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Baud Rate */}
                    <div className="space-y-2">
                      <Label htmlFor="baud-rate">Baud Rate</Label>
                      <Select 
                        value={config.baudRate.toString()} 
                        onValueChange={(value) => setConfig({...config, baudRate: parseInt(value)})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="300">300</SelectItem>
                          <SelectItem value="600">600</SelectItem>
                          <SelectItem value="1200">1200</SelectItem>
                          <SelectItem value="2400">2400</SelectItem>
                          <SelectItem value="4800">4800</SelectItem>
                          <SelectItem value="9600">9600</SelectItem>
                          <SelectItem value="19200">19200</SelectItem>
                          <SelectItem value="38400">38400</SelectItem>
                          <SelectItem value="57600">57600</SelectItem>
                          <SelectItem value="115200">115200</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Data Bits */}
                    <div className="space-y-2">
                      <Label htmlFor="data-bits">Data Bits</Label>
                      <Select 
                        value={config.dataBits.toString()} 
                        onValueChange={(value) => setConfig({...config, dataBits: parseInt(value)})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5</SelectItem>
                          <SelectItem value="6">6</SelectItem>
                          <SelectItem value="7">7</SelectItem>
                          <SelectItem value="8">8</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Stop Bits */}
                    <div className="space-y-2">
                      <Label htmlFor="stop-bits">Stop Bits</Label>
                      <Select 
                        value={config.stopBits.toString()} 
                        onValueChange={(value) => setConfig({...config, stopBits: parseInt(value)})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1</SelectItem>
                          <SelectItem value="2">2</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Parity */}
                    <div className="space-y-2">
                      <Label htmlFor="parity">Parity</Label>
                      <Select 
                        value={config.parity} 
                        onValueChange={(value: 'none' | 'even' | 'odd') => setConfig({...config, parity: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="even">Even</SelectItem>
                          <SelectItem value="odd">Odd</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Flow Control */}
                    <div className="space-y-2">
                      <Label htmlFor="flow-control">Flow Control</Label>
                      <Select 
                        value={config.flowControl} 
                        onValueChange={(value: 'none' | 'hardware') => setConfig({...config, flowControl: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="hardware">Hardware</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Serial Data Out (F4.5 X) */}
                    <div className="space-y-2">
                      <Label htmlFor="serial-data-out">Serial Data Out (F4.5 X)</Label>
                      <Select 
                        value={config.serialDataOut} 
                        onValueChange={(value: 'none' | 'continuous' | 'host') => setConfig({...config, serialDataOut: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">X=0: None (No serial data output)</SelectItem>
                          <SelectItem value="continuous">X=1: Continuous mode</SelectItem>
                          <SelectItem value="host">X=2: Host mode</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Checksum (F4.5.1 X) - Only show when continuous mode is selected */}
                    {config.serialDataOut === 'continuous' && (
                      <div className="space-y-2">
                        <Label htmlFor="checksum">Checksum (F4.5.1 X)</Label>
                        <Select 
                          value={config.checksum} 
                          onValueChange={(value: 'disabled' | 'enabled') => setConfig({...config, checksum: value})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="disabled">X=0: Disable checksum</SelectItem>
                            <SelectItem value="enabled">X=1: Enable checksum</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  {/* Current Configuration Display */}
                  <div className="mt-4 p-3 bg-white rounded border">
                    <h4 className="text-sm font-medium mb-2">Current Configuration:</h4>
                    <div className="text-xs text-gray-600 font-mono">
                      Baud Rate: {config.baudRate} | Data Bits: {config.dataBits} | Stop Bits: {config.stopBits} | Parity: {config.parity} | Flow Control: {config.flowControl}
                    </div>
                    <div className="text-xs text-gray-600 font-mono mt-1">
                      Serial Data Out: {config.serialDataOut} | Checksum: {config.checksum}
                    </div>
                  </div>

                  {/* Testing Instructions */}
                  <div className="mt-4 p-3 bg-blue-50 rounded border">
                    <h4 className="text-sm font-medium text-blue-900 mb-2">Testing Instructions:</h4>
                    <div className="text-xs text-blue-800 space-y-1">
                      <div>• <strong>Test All Configurations:</strong> Automatically tries common Mettler Toledo settings</div>
                      <div>• <strong>Connect with Current Config:</strong> Tests your manually selected settings</div>
                      <div>• <strong>Start with:</strong> Mettler Toledo Standard (9600) - most common setting</div>
                      <div>• <strong>If that fails:</strong> Try Fast (19200) or Slow (4800) configurations</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <Separator />

          <div className="flex flex-wrap gap-2">
            {!isConnected ? (
              <Button onClick={connectToWeighbridge} disabled={isRunning}>
                Connect with Current Config
              </Button>
            ) : (
              <Button 
                onClick={disconnectFromWeighbridge} 
                variant="destructive" 
                disabled={isRunning}
                className="bg-red-600 hover:bg-red-700"
              >
                Stop Connection
              </Button>
            )}
            
            {/* Emergency stop button - always available when running */}
            {isRunning && (
              <Button 
                onClick={async () => {
                  setIsRunning(false);
                  await weighbridgeService.disconnect();
                  setIsConnected(false);
                  setTestResult(null);
                }} 
                variant="destructive"
                className="bg-red-800 hover:bg-red-900"
              >
                Emergency Stop
              </Button>
            )}
            
            <Button 
              onClick={testAllConfigurations} 
              disabled={isRunning}
              variant="default"
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testing All Configs...
                </>
              ) : (
                'Test All Configurations'
              )}
            </Button>
            
            <Button 
              onClick={runConnectionTest} 
              disabled={!isConnected || isRunning}
              variant="secondary"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Running Test...
                </>
              ) : (
                'Test Current Connection'
              )}
            </Button>

            <Button 
              onClick={checkAvailablePorts} 
              disabled={isRunning}
              variant="outline"
            >
              Check Available Ports
            </Button>

            <Button 
              onClick={testDirectConnection} 
              disabled={isRunning}
              variant="outline"
            >
              {isRunning && !portTestResult ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testing Direct...
                </>
              ) : (
                'Test Direct Connection'
              )}
            </Button>
          </div>

          {testResult && (
            <div className="space-y-4">
              <Separator />
              
              {/* Overall Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  {getTestResultIcon(testResult.isConnected)}
                  <span className="text-sm font-medium">Connection</span>
                  <Badge variant={testResult.isConnected ? "default" : "destructive"}>
                    {testResult.isConnected ? "Connected" : "Disconnected"}
                  </Badge>
                </div>
                
                <div className="flex items-center gap-2">
                  {getTestResultIcon(testResult.deviceResponding)}
                  <span className="text-sm font-medium">Device Response</span>
                  <Badge variant={testResult.deviceResponding ? "default" : "destructive"}>
                    {testResult.deviceResponding ? "Responding" : "No Response"}
                  </Badge>
                </div>
                
                <div className="flex items-center gap-2">
                  {getTestResultIcon(testResult.weightReadingReceived)}
                  <span className="text-sm font-medium">Weight Reading</span>
                  <Badge variant={testResult.weightReadingReceived ? "default" : "destructive"}>
                    {testResult.weightReadingReceived ? "Received" : "No Data"}
                  </Badge>
                </div>
              </div>

              {/* Error Display */}
              {testResult.lastError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Error:</strong> {testResult.lastError}
                  </AlertDescription>
                </Alert>
              )}

              {/* Detailed Diagnostics */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Detailed Diagnostics:</h4>
                <div className="bg-gray-50 p-3 rounded-md space-y-1">
                  {testResult.diagnostics.map((diagnostic, index) => (
                    <div key={index} className="text-xs font-mono">
                      {diagnostic}
                    </div>
                  ))}
                </div>
              </div>

              {/* Continuous Mode Data Display */}
              {/* Large Weight Display */}
              {isConnected && weighbridgeService.getLastReading() && (
                <div className="space-y-4">
                  {/* Big Weight Display */}
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border-2 border-green-200">
                    <div className="text-center space-y-2">
                      <h3 className="text-lg font-semibold text-gray-700">Current Weight</h3>
                      <div className="text-6xl font-bold text-green-600 font-mono">
                        {weighbridgeService.getLastReading()?.weight?.toFixed(2) || '0.00'}
                      </div>
                      <div className="text-xl font-medium text-gray-600">
                        {weighbridgeService.getLastReading()?.unit || 'g'}
                      </div>
                      <div className="flex justify-center items-center gap-2">
                        {weighbridgeService.getLastReading()?.stable ? (
                          <Badge variant="default" className="bg-green-500">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Stable
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-yellow-500 text-white">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Unstable
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          Updated: {weighbridgeService.getLastReading()?.timestamp?.toLocaleTimeString() || 'N/A'}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Detailed Data */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Detailed Analysis:</h4>
                    <div className="bg-gray-50 p-3 rounded-md space-y-2">
                      {/* Hex Data Analysis */}
                      <div className="text-xs font-mono bg-white p-2 rounded border">
                        <strong>Raw Hex:</strong> {weighbridgeService.getLastReading()?.raw ? 
                          Array.from(weighbridgeService.getLastReading()!.raw).map(c => 
                            '0x' + c.charCodeAt(0).toString(16).padStart(2, '0')
                          ).join(' ') : 'N/A'}
                      </div>
                      
                      {/* Weight Extraction */}
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <strong>Raw Data:</strong> {JSON.stringify(weighbridgeService.getLastReading()?.raw || 'N/A')}
                        </div>
                        <div>
                          <strong>Parsed Weight:</strong> {weighbridgeService.getLastReading()?.weight} {weighbridgeService.getLastReading()?.unit}
                        </div>
                      </div>

                      {weighbridgeService.getLastReading()?.statusWords && (
                        <div className="text-xs">
                          <strong>Status Words:</strong> {JSON.stringify(weighbridgeService.getLastReading()?.statusWords)} 
                          <span className="ml-2 text-gray-500">
                            (Hex: {Array.from(weighbridgeService.getLastReading()!.statusWords).map(c => 
                              '0x' + c.charCodeAt(0).toString(16).padStart(2, '0')
                            ).join(' ')})
                          </span>
                        </div>
                      )}
                      
                      {weighbridgeService.getLastReading()?.tareWeight !== undefined && (
                        <div className="text-xs">
                          <strong>Tare Weight:</strong> {weighbridgeService.getLastReading()?.tareWeight} {weighbridgeService.getLastReading()?.unit}
                        </div>
                      )}
                      
                      {weighbridgeService.getLastReading()?.checksum && (
                        <div className="text-xs">
                          <strong>Checksum:</strong> {weighbridgeService.getLastReading()?.checksum}
                        </div>
                      )}
                      
                      {(weighbridgeService.getLastReading() as any)?.foxProValue !== undefined && (
                        <div className="text-xs mt-2 p-2 bg-blue-100 rounded">
                          <strong>FoxPro-Style Value:</strong> {(weighbridgeService.getLastReading() as any)?.foxProValue}
                        </div>
                      )}
                      
                      {/* Weight Conversion Test */}
                      <div className="text-xs mt-2 p-2 bg-purple-100 rounded">
                        <strong>Weight Conversion Analysis:</strong>
                        <div className="mt-1 space-y-1">
                          <div>Raw String: "{weighbridgeService.getLastReading()?.raw?.substring(4, 16) || 'N/A'}"</div>
                          <div>Should be: {(weighbridgeService.getLastReading() as any)?.foxProValue || 0} kg (based on FoxPro)</div>
                          <div>Currently parsed as: {weighbridgeService.getLastReading()?.weight || 0} {weighbridgeService.getLastReading()?.unit || 'kg'}</div>
                          <div className={`font-bold ${Math.abs((weighbridgeService.getLastReading()?.weight || 0) - ((weighbridgeService.getLastReading() as any)?.foxProValue || 0)) < 0.1 ? 'text-green-600' : 'text-red-600'}`}>
                            Conversion: {Math.abs((weighbridgeService.getLastReading()?.weight || 0) - ((weighbridgeService.getLastReading() as any)?.foxProValue || 0)) < 0.1 ? '✅ Correct' : '❌ Needs Fix'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Recommendations */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Recommendations:</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  {!testResult.isConnected && (
                    <div>• Ensure the weighing machine is powered on and connected via USB</div>
                  )}
                  {testResult.isConnected && !testResult.deviceResponding && (
                    <div>• Check the serial communication settings on the weighing machine</div>
                  )}
                  {testResult.deviceResponding && !testResult.weightReadingReceived && (
                    <div>• Place a weight on the scale and try again</div>
                  )}
                  {testResult.lastError && (
                    <div>• Check the connection guide for troubleshooting steps</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Available Ports Display */}
          {availablePorts.length > 0 && (
            <div className="mt-4 p-4 bg-gray-50 rounded-md">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Available Serial Ports:</h4>
              <div className="text-xs text-gray-600 space-y-1">
                {availablePorts.map((port, index) => (
                  <div key={index} className="font-mono">
                    Port {index + 1}: {port.getInfo ? JSON.stringify(port.getInfo()) : 'Unknown port info'}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direct Connection Test Results */}
          {portTestResult && (
            <div className="mt-4 p-4 bg-gray-50 rounded-md">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Direct Connection Test Results:</h4>
              <div className="text-xs text-gray-600 space-y-2">
                {portTestResult.error && (
                  <div className="text-red-600 font-medium">Error: {portTestResult.error}</div>
                )}
                {portTestResult.results && portTestResult.results.map((test: any, index: number) => (
                  <div key={index} className="border rounded p-2">
                    <div className="font-medium">
                      Port {index + 1}: {test.result.success ? '✅ Success' : '❌ Failed'}
                    </div>
                    
                    {test.result.success && test.result.workingConfig && (
                      <div className="mt-2 p-2 bg-green-100 rounded">
                        <div className="font-medium text-green-800">✅ Working Configuration Found!</div>
                        <div className="text-green-700 mt-1">
                          <div>Baud Rate: {test.result.workingConfig.baudRate}</div>
                          <div>Data Bits: {test.result.workingConfig.dataBits}</div>
                          <div>Stop Bits: {test.result.workingConfig.stopBits}</div>
                          <div>Parity: {test.result.workingConfig.parity}</div>
                          <div>Flow Control: {test.result.workingConfig.flowControl}</div>
                        </div>
                      </div>
                    )}
                    
                    {test.result.error && (
                      <div className="text-red-600 mt-1">Error: {test.result.error}</div>
                    )}
                    
                    {test.result.errorAnalysis && (
                      <div className="mt-2 p-2 bg-red-100 rounded">
                        <div className="font-medium text-red-800">Error Analysis:</div>
                        <div className="text-red-700">{test.result.errorAnalysis}</div>
                      </div>
                    )}
                    
                    {test.result.suggestions && test.result.suggestions.length > 0 && (
                      <div className="mt-2 p-2 bg-yellow-100 rounded">
                        <div className="font-medium text-yellow-800">Troubleshooting Suggestions:</div>
                        <ul className="text-yellow-700 mt-1 list-disc list-inside">
                          {test.result.suggestions.map((suggestion: string, idx: number) => (
                            <li key={idx}>{suggestion}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {test.result.portInfo && (
                      <div className="mt-2 p-2 bg-blue-100 rounded">
                        <div className="font-medium text-blue-800">Port Information:</div>
                        <div className="text-blue-700 mt-1">
                          <div>Connected: {test.result.portInfo.connected ? 'Yes' : 'No'}</div>
                          <div>Readable: {test.result.portInfo.readable}</div>
                          <div>Writable: {test.result.portInfo.writable}</div>
                          {test.result.portInfo.hardwareInfo && (
                            <div className="mt-1">
                              <div>Hardware Info: {JSON.stringify(test.result.portInfo.hardwareInfo)}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Reference */}
          <div className="mt-6 p-4 bg-blue-50 rounded-md">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Quick Reference:</h4>
            <div className="text-xs text-blue-800 space-y-1">
              <div>• <strong>Baud Rate:</strong> 9600 (standard), 19200 (fast), 4800 (slow)</div>
              <div>• <strong>Data Format:</strong> 8 data bits, 1 stop bit, no parity</div>
              <div>• <strong>Commands:</strong> S (stable weight), SI (immediate weight), Z (zero), T (tare)</div>
              <div>• <strong>Browser:</strong> Chrome, Edge, or Opera required for Web Serial API</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
