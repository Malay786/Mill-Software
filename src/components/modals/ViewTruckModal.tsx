import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useMarkTruckOutMutation } from "@/store/api";

interface ViewTruckModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: {
    id?: string;
    vehicleNumber?: string;
    supplierName?: string;
    product?: string;
    quantity?: number;
    bag?: number;
    rate?: number;
    grossWeight?: number;
    scannedWeight?: number;
    totalAmount?: number;
    state?: string;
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
      console.error("Truck out failed", e);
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
              <Label className="text-sm font-medium text-muted-foreground">Product</Label>
              <p className="text-base font-medium">{truck.product}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Quantity</Label>
              <p className="text-base font-medium">{truck.quantity}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Bag Count</Label>
              <p className="text-base font-medium">{truck.bag}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
              <p className="text-base font-medium">₹{Number(truck.rate ?? 0).toFixed(2)}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Gross Weight</Label>
              <p className="text-base font-medium">{truck.grossWeight} kg</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Scanned Weight</Label>
              <p className="text-base font-medium">{truck.scannedWeight} kg</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
              <p className="text-base font-medium">₹{Number(truck.totalAmount ?? 0).toFixed(2)}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">State</Label>
              <p className="text-base font-medium">{truck.state}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
              <p className="text-base font-medium">{new Date(truck.entryTime || '').toLocaleString()}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Receiver Name</Label>
              <p className="text-base font-medium">{truck.receiverName || "Agra Rollers"}</p>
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
          {truck.state !== 'Completed' && (
            <div className="grid grid-cols-2 gap-4 items-end">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Tare Weight (kg)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tareWeight}
                  onChange={(e) => setTareWeight(e.target.value)}
                  placeholder="Enter tare weight"
                />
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
          )}

          {truck.state === 'Completed' && (
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}