import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Usb, AlertCircle, CheckCircle, HelpCircle } from "lucide-react";
import { weighbridgeService, type SerialPortInfo } from "@/services/weighbridgeService";

interface PortOption {
  port: SerialPort;
  info: SerialPortInfo;
  deviceName: string;
  isRecommended: boolean;
}

interface SerialPortSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPortSelected: (port: SerialPort) => void;
}

export function SerialPortSelectionDialog({
  open,
  onOpenChange,
  onPortSelected,
}: SerialPortSelectionDialogProps) {
  const [availablePorts, setAvailablePorts] = useState<PortOption[]>([]);
  const [selectedPortIndex, setSelectedPortIndex] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Scan for available ports when dialog opens
  useEffect(() => {
    if (open) {
      scanPorts();
    }
  }, [open]);

  const scanPorts = async () => {
    setIsScanning(true);
    setError(null);
    
    try {
      const ports = await weighbridgeService.getAvailablePorts();
      
      if (ports.length === 0) {
        setError("No serial ports found. Please connect your weighbridge device and try again.");
        setAvailablePorts([]);
        return;
      }

      const portOptions: PortOption[] = await Promise.all(
        ports.map(async (port, index) => {
          const info = await weighbridgeService.getPortInfo(port);
          const deviceName = weighbridgeService.identifyDevice(info);
          
          // Check if this might be a weighbridge device
          const isRecommended = deviceName.toLowerCase().includes('mettler') ||
                               deviceName.toLowerCase().includes('scale') ||
                               deviceName.toLowerCase().includes('ftdi') ||
                               deviceName.toLowerCase().includes('cp210') ||
                               deviceName.toLowerCase().includes('pl2303');
          
          return {
            port,
            info,
            deviceName,
            isRecommended,
          };
        })
      );

      // Sort to put recommended devices first
      portOptions.sort((a, b) => {
        if (a.isRecommended && !b.isRecommended) return -1;
        if (!a.isRecommended && b.isRecommended) return 1;
        return 0;
      });

      setAvailablePorts(portOptions);
      
      // Auto-select first recommended port if available
      const firstRecommended = portOptions.findIndex(p => p.isRecommended);
      if (firstRecommended !== -1) {
        setSelectedPortIndex(firstRecommended.toString());
      }
    } catch (err: any) {
      setError(err.message || "Failed to scan for serial ports");
    } finally {
      setIsScanning(false);
    }
  };

  const handleConnect = () => {
    const index = parseInt(selectedPortIndex);
    if (!isNaN(index) && availablePorts[index]) {
      onPortSelected(availablePorts[index].port);
      onOpenChange(false);
    }
  };

  const handleRequestNewPort = async () => {
    try {
      // This will trigger the browser's port selection dialog
      await weighbridgeService.connect();
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to request new port");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Usb className="h-5 w-5" />
            Select Weighbridge Serial Port
          </DialogTitle>
          <DialogDescription>
            Choose the serial port connected to your Mettler Toledo 8142 Pro Plus weighbridge.
            Look for FTDI, CP210x, or PL2303 adapters which are commonly used with weighbridges.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isScanning ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-3" />
              <span>Scanning for serial ports...</span>
            </div>
          ) : availablePorts.length > 0 ? (
            <>
              <div className="space-y-2">
                <Label>Available Serial Ports ({availablePorts.length} found)</Label>
                <RadioGroup value={selectedPortIndex} onValueChange={setSelectedPortIndex}>
                  {availablePorts.map((portOption, index) => (
                    <div
                      key={index}
                      className={`flex items-center space-x-2 p-3 rounded-lg border ${
                        portOption.isRecommended ? 'border-green-500 bg-green-50 dark:bg-green-950' : 'border-gray-200'
                      }`}
                    >
                      <RadioGroupItem value={index.toString()} id={`port-${index}`} />
                      <Label
                        htmlFor={`port-${index}`}
                        className="flex-1 cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {portOption.deviceName}
                            {portOption.isRecommended && (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Recommended
                              </Badge>
                            )}
                          </div>
                          {portOption.info.usbVendorId && (
                            <div className="text-sm text-muted-foreground mt-1">
                              USB ID: {`0x${portOption.info.usbVendorId.toString(16).padStart(4, '0')}:0x${portOption.info.usbProductId?.toString(16).padStart(4, '0')}`}
                            </div>
                          )}
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <Alert>
                <HelpCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Tip:</strong> The Mettler Toledo weighbridge typically connects through an FTDI, 
                  CP210x, or PL2303 USB-to-Serial adapter. If you're unsure, try the recommended ports first.
                </AlertDescription>
              </Alert>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No previously connected serial ports found.
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between">
          <Button
            variant="outline"
            onClick={handleRequestNewPort}
            disabled={isScanning}
          >
            <Usb className="h-4 w-4 mr-2" />
            Request New Port
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConnect}
              disabled={!selectedPortIndex || isScanning}
            >
              Connect
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}