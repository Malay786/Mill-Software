import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

interface ViewTruckModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: any;
}

export function ViewTruckModal({ open, onOpenChange, truck }: ViewTruckModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            Truck In Summary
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
              <Label className="text-sm font-medium text-muted-foreground">Quantity</Label>
              <p className="text-base font-medium">{truck.quantity}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Bag Count</Label>
              <p className="text-base font-medium">{truck.bag}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
              <p className="text-base font-medium">₹{truck.rate}</p>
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
              <p className="text-base font-medium">₹{truck.totalAmount}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">State</Label>
              <p className="text-base font-medium">{truck.state}</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
              <p className="text-base font-medium">{new Date(truck.entryTime).toLocaleString()}</p>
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

            {truck.senderMandiLicense && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Sender Mandi License</Label>
                <p className="text-base font-medium">{truck.senderMandiLicense}</p>
              </div>
            )}

            {truck.receiverMandiLicense && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Receiver Mandi License</Label>
                <p className="text-base font-medium">{truck.receiverMandiLicense}</p>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}