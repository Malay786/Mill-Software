import React from 'react';
import { WeighbridgeConnectionTest } from '@/components/WeighbridgeConnectionTest';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, ExternalLink } from 'lucide-react';

export default function WeighbridgeTest() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Mettler Toledo 8142 Pro Plus Connection Test</h1>
        <p className="text-gray-600">
          Test and diagnose the connection to your Mettler Toledo 8142 Pro Plus weighing machine
        </p>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Before testing:</strong> Ensure your Mettler Toledo 8142 Pro Plus is powered on, 
          connected via USB cable, and you're using Chrome, Edge, or Opera browser. 
          For detailed setup instructions, see the{' '}
          <a 
            href="/METTLER_TOLEDO_8142_CONNECTION_GUIDE.md" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 underline"
          >
            Connection Guide
            <ExternalLink className="h-3 w-3" />
          </a>
        </AlertDescription>
      </Alert>

      <WeighbridgeConnectionTest />

      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting Tips</CardTitle>
          <CardDescription>
            Common issues and solutions for Mettler Toledo 8142 Pro Plus connection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Hardware Issues</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Check USB cable connection</li>
                <li>• Verify scale is powered on</li>
                <li>• Check COM port in Device Manager</li>
                <li>• Try different USB port</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Software Issues</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Use supported browser (Chrome/Edge/Opera)</li>
                <li>• Grant serial port permissions</li>
                <li>• Check device drivers</li>
                <li>• Restart browser if needed</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Scale Settings (COM2 Program Block)</h4>
            <div className="text-sm text-gray-600">
              Ensure your Mettler Toledo 8142 Pro Plus is configured for:
              <ul className="mt-1 space-y-1">
                <li>• <strong>F4.1 Baud Rate:</strong> 1200 (default) or test other rates</li>
                <li>• <strong>F4.2 Data Bits:</strong> 8 data bits</li>
                <li>• <strong>F4.3 Parity:</strong> 0 (No parity)</li>
                <li>• <strong>F4.5 Serial Data Out:</strong> 1 (Continuous mode)</li>
                <li>• <strong>F4.5.1 Checksum:</strong> 0 (Disable checksum)</li>
                <li>• RS-232 communication enabled</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Serial Data Out Modes (F4.5 X)</h4>
            <div className="text-sm text-gray-600">
              The Mettler Toledo 8142 Pro Plus supports different serial output modes:
              <ul className="mt-1 space-y-1">
                <li>• <strong>X=0 (None):</strong> No serial data output</li>
                <li>• <strong>X=1 (Continuous):</strong> 21-character messages sent continuously</li>
                <li>• <strong>X=2 (Host):</strong> Request/response mode with host system</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Continuous Mode Output Format</h4>
            <div className="text-sm text-gray-600">
              When using continuous mode (X=1), the scale sends:
              <ul className="mt-1 space-y-1">
                <li>• <strong>21-character messages</strong> sent continuously</li>
                <li>• <strong>STX + Status + Weight + Tare + CR + LF + Checksum</strong></li>
                <li>• <strong>Real-time updates</strong> as display changes</li>
                <li>• <strong>Status bits</strong> indicate stability and decimal position</li>
                <li>• <strong>Automatic parsing</strong> of weight values and units</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Checksum Settings (F4.5.1 X)</h4>
            <div className="text-sm text-gray-600">
              When using continuous mode, you can enable/disable checksum:
              <ul className="mt-1 space-y-1">
                <li>• <strong>X=0 (Disable):</strong> No checksum validation (recommended for testing)</li>
                <li>• <strong>X=1 (Enable):</strong> 2-byte checksum for error detection</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Troubleshooting Serial Port Connection</h4>
            <div className="text-sm text-gray-600">
              If you get "Failed to open serial port" error:
              <ul className="mt-1 space-y-1">
                <li>• <strong>Check USB Connection:</strong> Ensure the device is connected via USB</li>
                <li>• <strong>Power On:</strong> Verify the Mettler Toledo 8142 Pro Plus is powered on</li>
                <li>• <strong>Port Conflicts:</strong> Check if another application is using the port</li>
                <li>• <strong>USB Cable:</strong> Try disconnecting and reconnecting the USB cable</li>
                <li>• <strong>Device Manager:</strong> Check for COM port conflicts in Windows Device Manager</li>
                <li>• <strong>Drivers:</strong> Ensure proper USB-to-Serial drivers are installed</li>
                <li>• <strong>Browser Permissions:</strong> Grant serial port access when prompted</li>
                <li>• <strong>Try Different Baud Rates:</strong> Test 1200, 9600, 19200, 4800</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
