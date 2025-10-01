import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { Scan, Wifi, WifiOff } from "lucide-react";
import { useMarkTruckOutMutation } from "@/store/api";
import { useToast } from "@/hooks/use-toast-redux";
import { weighbridgeService, type WeightReading } from "@/services/weighbridgeService";
import { SerialPortSelectionDialog } from "./SerialPortSelectionDialog";
import { RECEIVER_NAME } from "@/constants";

interface ViewTruckModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: {
    id?: string;
    vehicleNumber?: string;
    supplierName?: string;
    bag?: number;
    rate?: number;
    grossWeight?: number;
    scannedWeight?: number;
    totalAmount?: number;
    entryTime?: string;
    receiverName?: string;
    senderGST?: string;
    receiverGST?: string;
    hsnCode?: string;
    senderMandiLicense?: string;
    receiverMandiLicense?: string;
  } | null;
}

export function ViewTruckModal({ open, onOpenChange, truck }: ViewTruckModalProps) {
  const [tareWeight, setTareWeight] = useState<string>("");
  const [markTruckOut, { isLoading: markingOut }] = useMarkTruckOutMutation();
  const [error, setError] = useState<string>("");
  
  // Weight bridge scanning states
  const [weighbridgeConnected, setWeighbridgeConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedWeight, setLastScannedWeight] = useState<WeightReading | null>(null);
  const [showPortDialog, setShowPortDialog] = useState(false);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string>("");
  const [liveWeight, setLiveWeight] = useState<WeightReading | null>(null);
  
  const { show } = useToast();

  // Monitor weighbridge connection
  useEffect(() => {
    if (!open) return;
    
    const checkConnection = () => {
      setWeighbridgeConnected(weighbridgeService.getConnectionStatus());
    };

    // Check initial connection
    checkConnection();

    // Set up interval to check connection status
    const interval = setInterval(checkConnection, 2000);

    return () => clearInterval(interval);
  }, [open]);

  // Real-time weight monitoring (similar to WeightBridgeComparisonModal)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (weighbridgeConnected) {
      // Poll for weight updates every 200ms for more responsive updates
      interval = setInterval(() => {
        const currentReading = weighbridgeService.getLastReading();
        
        if (currentReading) {
          // Always update if we get a reading, even if it's the same
          setLiveWeight(currentReading);
        }
      }, 200);
    } else {
      // Clear live weight when disconnected
      setLiveWeight(null);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [weighbridgeConnected]);

  // Cleanup weighbridge connection when modal closes
  useEffect(() => {
    return () => {
      if (weighbridgeConnected) {
        weighbridgeService.disconnect().catch(() => {});
      }
    };
  }, [weighbridgeConnected]);

  // Connect to weighbridge
  const handleConnectWeighbridge = async () => {
    if (!weighbridgeService.isSupported()) {
      show({
        title: "Not Supported",
        description: "Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.",
        variant: 'destructive',
      });
      return;
    }
    
    // Show port selection dialog
    setShowPortDialog(true);
  };

  // Handle port selection from dialog
  const handlePortSelected = async (port: SerialPort) => {
    setIsConnecting(true);
    setShowPortDialog(false);
    
    try {
      // Get port info for display
      const portInfo = await weighbridgeService.getPortInfo(port);
      const deviceName = weighbridgeService.identifyDevice(portInfo);
      setConnectedDeviceName(deviceName);
      
      // Try connecting with auto-configuration for Mettler Toledo 8142
      await weighbridgeService.connectWithAutoConfig(port);
      
      setWeighbridgeConnected(true);
      
      // Immediately try to get current weight reading
      setTimeout(() => {
        const currentReading = weighbridgeService.getLastReading();
        if (currentReading) {
          setLiveWeight(currentReading);
        }
      }, 1000); // Wait 1 second for initial data
      
      show({
        title: "Connected",
        description: `Successfully connected to ${deviceName}. The system automatically configured the optimal settings.`,
        variant: 'success',
      });
    } catch (error: any) {
      console.error('Failed to connect to weighbridge:', error);
      
      show({
        title: "Connection Failed",
        description: `${error.message}\n\nPlease check the connection guide for troubleshooting steps.`,
        variant: 'destructive',
      });
      setConnectedDeviceName("");
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect from weighbridge
  const handleDisconnectWeighbridge = async () => {
    try {
      await weighbridgeService.disconnect();
      setWeighbridgeConnected(false);
      setLastScannedWeight(null);
      setLiveWeight(null);
      setConnectedDeviceName("");
      show({
        title: "Disconnected",
        description: "Disconnected from weighbridge",
        variant: 'default',
      });
    } catch (error: any) {
      console.error('Failed to disconnect from weighbridge:', error);
      show({
        title: "Disconnect Error",
        description: error.message || "Error disconnecting from weighbridge",
        variant: 'destructive',
      });
    }
  };

  // Scan weight from Mettler Toledo
  const scanTareWeight = async () => {
    if (!weighbridgeConnected) {
      show({
        title: "Not Connected",
        description: "Please connect to the weighbridge first.",
        variant: 'destructive',
      });
      return;
    }

    setIsScanning(true);
    try {
      // Get stable weight reading
      const reading = await weighbridgeService.getStableWeight();
      
      if (reading && reading.weight > 0) {
        // Convert to string for input field
        const weightValue = reading.weight.toString();
        
        // Update form with scanned weight
        setTareWeight(weightValue);
        
        setLastScannedWeight(reading);
        
        show({
          title: "Tare Weight Scanned",
          description: `Tare weight: ${reading.weight} ${reading.unit} ${reading.stable ? '(Stable)' : '(Unstable)'}`,
          variant: 'success',
        });
      } else {
        show({
          title: "Invalid Reading",
          description: "Unable to get a valid weight reading. Please ensure there is weight on the scale.",
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      show({
        title: "Scan Failed",
        description: error.message || "Failed to scan weight from weighbridge",
        variant: 'destructive',
      });
    } finally {
      setIsScanning(false);
    }
  };

  if (!truck) {
    return null;
  }

  const handleTruckOut = async () => {
    if (!truck.vehicleNumber) return;
    if (!tareWeight || Number(tareWeight) <= 0) {
      setError("Please enter a valid tare weight (> 0)");
      return;
    }
    try {
      await markTruckOut({ vehicle_no: truck.vehicleNumber, tare_weight: Number(tareWeight) }).unwrap();
      setTareWeight("");
      setError("");
      onOpenChange(false);
    } catch (e) {
      // Optionally show a toast here

    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Truck Out - {truck.vehicleNumber}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Vehicle Number</Label>
              <p className="text-base font-medium">{truck.vehicleNumber}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Supplier Name</Label>
              <p className="text-base font-medium">{truck.supplierName}</p>
            </div>


            <div>
              <Label className="text-sm font-medium text-muted-foreground">Bag Count</Label>
              <p className="text-base font-medium">{truck.bag}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Bill Rate</Label>
              <p className="text-base font-medium">₹{Number(truck.rate ?? 0).toFixed(2)}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Gross Weight</Label>
              <p className="text-base font-medium">{truck.grossWeight} kg</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Scanned Weight (Bill Weight)</Label>
              <p className="text-base font-medium">{truck.scannedWeight} quintal</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
              <p className="text-base font-medium">₹{Number(truck.totalAmount ?? 0).toFixed(2)}</p>
            </div>


            <div>
              <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
              <p className="text-base font-medium">{new Date(truck.entryTime || '').toLocaleString()}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Receiver Name</Label>
              <p className="text-base font-medium">{truck.receiverName || RECEIVER_NAME}</p>
            </div>

            {truck.senderGST && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Sender GST</Label>
                <p className="text-base font-medium">{truck.senderGST}</p>
              </div>
            )}

            {truck.receiverGST && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Receiver GST</Label>
                <p className="text-base font-medium">{truck.receiverGST}</p>
              </div>
            )}

            {truck.hsnCode && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">HSN Code</Label>
                <p className="text-base font-medium">{truck.hsnCode}</p>
              </div>
            )}
          </div>

          {/* Truck Out Controls */}
          <div className="grid grid-cols-2 gap-4 items-end">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Tare Weight (kg)</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tareWeight}
                  onChange={(e) => setTareWeight(e.target.value)}
                  placeholder="Enter tare weight"
                  className="flex-1"
                />
                <div className="flex gap-1">
                  {!weighbridgeConnected ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleConnectWeighbridge}
                      disabled={isConnecting}
                      title="Connect to Mettler Toledo weighbridge"
                    >
                      {isConnecting ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : (
                        <WifiOff className="h-4 w-4" />
                      )}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDisconnectWeighbridge}
                      title="Disconnect from weighbridge"
                      className="text-green-600 border-green-600"
                    >
                      <Wifi className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant={weighbridgeConnected ? "default" : "outline"}
                    size="sm"
                    onClick={scanTareWeight}
                    disabled={!weighbridgeConnected || isScanning}
                    title={weighbridgeConnected ? "Scan weight from weighbridge" : "Connect to weighbridge first"}
                  >
                    {isScanning ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : (
                      <Scan className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              {weighbridgeConnected && (
                <p className="text-green-600 text-xs mt-1 flex items-center gap-1">
                  <Wifi className="h-3 w-3" />
                  Connected to {connectedDeviceName || "Weighbridge"}
                </p>
              )}
              {lastScannedWeight && (
                <p className="text-muted-foreground text-xs mt-1">
                  Last scanned: {lastScannedWeight.weight} {lastScannedWeight.unit} at {lastScannedWeight.timestamp.toLocaleTimeString()}
                </p>
              )}
              {/* Live Weight Display */}
              {weighbridgeConnected && liveWeight && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-800 font-medium text-sm">Live Weight:</p>
                      <p className="text-green-900 font-bold text-lg">
                        {liveWeight.weight} {liveWeight.unit}
                        {liveWeight.stable ? (
                          <span className="ml-2 text-green-600 text-xs">✓ Stable</span>
                        ) : (
                          <span className="ml-2 text-yellow-600 text-xs">⚡ Changing</span>
                        )}
                      </p>
                      <p className="text-green-600 text-xs">
                        Updated: {liveWeight.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setTareWeight(liveWeight.weight.toString());
                        show({
                          title: "Weight Updated",
                          description: `Tare weight set to ${liveWeight.weight} ${liveWeight.unit}`,
                          variant: 'success',
                        });
                      }}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      Use This Weight
                    </Button>
                  </div>
                </div>
              )}
              {error && (
                <p className="text-sm text-destructive mt-1">{error}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button onClick={handleTruckOut} disabled={markingOut || !tareWeight}>
                {markingOut ? 'Marking Out...' : 'Mark as Out'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
      
      {/* Serial Port Selection Dialog */}
      <SerialPortSelectionDialog 
        open={showPortDialog}
        onOpenChange={setShowPortDialog}
        onPortSelected={handlePortSelected}
      />
    </Dialog>
  );
}