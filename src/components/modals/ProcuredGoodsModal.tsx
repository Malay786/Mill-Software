import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { Scan, Wifi, WifiOff } from "lucide-react";
import { useCreateFinishedGoodsEntryMutation } from "@/store/api";
import { useToast } from "@/hooks/use-toast-redux";
import { weighbridgeService, type WeightReading } from "@/services/weighbridgeService";
import { SerialPortSelectionDialog } from "./SerialPortSelectionDialog";

interface ProcuredGoodsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTruckIn: () => void;
}

export function ProcuredGoodsModal({ open, onOpenChange, onTruckIn }: ProcuredGoodsModalProps) {
  const [vehicleNo, setVehicleNo] = useState<string>("");
  const [emptyTruckWeight, setEmptyTruckWeight] = useState<string>("");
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
  const [createEntry, { isLoading: isCreating }] = useCreateFinishedGoodsEntryMutation();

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

  // Real-time weight monitoring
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

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setVehicleNo("");
      setEmptyTruckWeight("");
      setError("");
      setLastScannedWeight(null);
      setLiveWeight(null);
    }
  }, [open]);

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
  const scanEmptyTruckWeight = async () => {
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
        setEmptyTruckWeight(weightValue);
        
        setLastScannedWeight(reading);
        
        show({
          title: "Empty Truck Weight Scanned",
          description: `Empty truck weight: ${reading.weight} ${reading.unit} ${reading.stable ? '(Stable)' : '(Unstable)'}`,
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

  // Handle Truck In submission
  const handleTruckIn = async () => {
    setError("");
    
    // Validation
    if (!vehicleNo || !vehicleNo.trim()) {
      setError("Vehicle number is required");
      return;
    }
    
    if (!emptyTruckWeight || Number(emptyTruckWeight) <= 0) {
      setError("Please enter a valid empty truck weight (> 0)");
      return;
    }

    try {
      const result = await createEntry({
        vehicle_no: vehicleNo.trim().toUpperCase(),
        empty_truck_weight: Number(emptyTruckWeight),
      }).unwrap();
      
      console.log('Create finished goods entry result:', result);
      
      // Backend returns: { success: boolean, message: string, data: FinishedGoodsEntry }
      if (result && result.success) {
        show({
          title: "Success",
          description: result.message || "Truck In entry created successfully.",
          variant: 'success',
        });
        
        // Reset form
        setVehicleNo("");
        setEmptyTruckWeight("");
        setError("");
        
        // Close modal and refresh table
        onOpenChange(false);
        onTruckIn();
      } else {
        // Handle case where backend returns error in response
        const errorMessage = result?.message || "Failed to create truck in entry";
        setError(errorMessage);
        show({
          title: "Error",
          description: errorMessage,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error creating finished goods entry:', error);
      const errorMessage = 
        error?.data?.error || 
        error?.data?.message || 
        error?.data?.detail ||
        (typeof error?.data === 'string' ? error.data : null) ||
        "Failed to create truck in entry";
      setError(errorMessage);
      show({
        title: "Error",
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Finished Goods - Truck In</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Vehicle Number Input */}
          <div>
            <Label htmlFor="vehicle_no" className="text-sm font-medium">
              Vehicle Number *
            </Label>
            <Input
              id="vehicle_no"
              type="text"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              placeholder="Enter vehicle number"
              className="mt-1"
              autoFocus
            />
          </div>

          {/* Empty Truck Weight Input */}
          <div>
            <Label htmlFor="empty_truck_weight" className="text-sm font-medium">
              Empty Truck Weight (kg) *
            </Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="empty_truck_weight"
                type="number"
                min="0"
                step="0.01"
                value={emptyTruckWeight}
                onChange={(e) => setEmptyTruckWeight(e.target.value)}
                placeholder="Enter empty truck weight"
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
                  onClick={scanEmptyTruckWeight}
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
                      setEmptyTruckWeight(liveWeight.weight.toString());
                      show({
                        title: "Weight Updated",
                        description: `Empty truck weight set to ${liveWeight.weight} ${liveWeight.unit}`,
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

          {/* Action Buttons */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button 
              onClick={handleTruckIn} 
              disabled={isCreating || !vehicleNo || !emptyTruckWeight || Number(emptyTruckWeight) <= 0}
              className="bg-primary hover:bg-primary/90"
            >
              {isCreating ? 'Creating...' : 'Truck In'}
            </Button>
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

