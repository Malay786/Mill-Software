import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TruckOutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: any;
  onTruckOut: (truckId: string, tearWeight: number) => void;
}

export function TruckOutModal({ open, onOpenChange, truck, onTruckOut }: TruckOutModalProps) {
  const [tearWeight, setTearWeight] = useState("");
  const [tearWeightError, setTearWeightError] = useState("");
  const { toast } = useToast();

  const handleOut = () => {
    if (!tearWeight) {
      setTearWeightError("Tear weight is required.");
      return;
    }

    const tearWeightNum = parseFloat(tearWeight);
    if (isNaN(tearWeightNum) || tearWeightNum <= 0) {
      setTearWeightError("Please enter a valid tear weight.");
      return;
    }

    setTearWeightError("");
    onTruckOut(truck.id, tearWeightNum);
    setTearWeight("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            Truck Out - {truck.vehicleNumber}
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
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
              <Label className="text-sm font-medium text-muted-foreground">State</Label>
              <p className="text-base font-medium">{truck.state}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Gross Weight</Label>
              <p className="text-base font-medium">{truck.grossWeight} kg</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
              <p className="text-base font-medium">{new Date(truck.entryTime).toLocaleString()}</p>
            </div>

            {truck.quantity && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Quantity</Label>
                <p className="text-base font-medium">{truck.quantity}</p>
              </div>
            )}

            {truck.bag && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Bag Count</Label>
                <p className="text-base font-medium">{truck.bag}</p>
              </div>
            )}

            {truck.rate && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
                <p className="text-base font-medium">₹{truck.rate}</p>
              </div>
            )}

            {truck.scannedWeight && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Scanned Weight</Label>
                <p className="text-base font-medium">{truck.scannedWeight} kg</p>
              </div>
            )}

            {truck.totalAmount && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
                <p className="text-base font-medium">₹{truck.totalAmount}</p>
              </div>
            )}
          </div>

          <div className="border-t pt-6">
            <div className="max-w-xs">
              <Label htmlFor="tearWeight">Tear Weight (Empty truck weight after unloading)</Label>
              <Input
                id="tearWeight"
                type="number"
                value={tearWeight}
                onChange={(e) => {
                  setTearWeight(e.target.value);
                  setTearWeightError("");
                }}
                placeholder="Enter tear weight in kg"
                className={tearWeightError ? "border-destructive" : ""}
              />
              {tearWeightError && (
                <p className="text-sm text-destructive mt-1">{tearWeightError}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleOut}>
              Out
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}