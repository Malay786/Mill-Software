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
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedWeight, setLastScannedWeight] = useState<WeightReading | null>(null);
  const [showPortDialog, setShowPortDialog] = useState(false);
  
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
                  {!weighbridgeConnected && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowPortDialog(true)}
                      className="px-2 flex items-center gap-1"
                    >
                      <WifiOff className="h-3 w-3" />
                      Connect
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={scanTareWeight}
                    disabled={isScanning || !weighbridgeConnected}
                    className="px-2 flex items-center gap-1"
                  >
                    {isScanning ? (
                      <>
                        <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full"></div>
                        Scanning...
                      </>
                    ) : (
                      <>
                        <Scan className="h-4 w-4" />
                        Scan
                      </>
                    )}
                  </Button>
                </div>
              </div>
              {weighbridgeConnected && (
                <div className="flex items-center gap-1 mt-1">
                  <Wifi className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600">Weighbridge Connected</span>
                </div>
              )}
              {lastScannedWeight && (
                <div className="text-xs text-muted-foreground mt-1">
                  Last reading: {lastScannedWeight.weight} {lastScannedWeight.unit} 
                  {lastScannedWeight.stable ? ' (Stable)' : ' (Unstable)'}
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
        onPortSelected={() => {
          // Port selected, dialog will handle connection
          setShowPortDialog(false);
        }}
      />
    </Dialog>
  );
}