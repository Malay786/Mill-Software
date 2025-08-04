import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

interface POMatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: any;
}

interface POData {
  orderId: string;
  supplierName: string;
  product: string;
  quantity: number;
  rate: number;
  totalAmount: number;
  expectedDeliveryDate: string;
}

export function POMatchModal({ open, onOpenChange, truck }: POMatchModalProps) {
  const [poData, setPOData] = useState<POData | null>(null);
  const [mismatches, setMismatches] = useState<string[]>([]);

  useEffect(() => {
    if (open && truck) {
      // Simulate fetching PO data based on truck data
      // In real app, this would match by Invoice ID or Order ID
      const mockPOData: POData = {
        orderId: `PO-${truck.id}`,
        supplierName: truck.supplierName,
        product: truck.product,
        quantity: truck.quantity + 5, // Simulate mismatch
        rate: truck.rate,
        totalAmount: truck.totalAmount - 1000, // Simulate mismatch
        expectedDeliveryDate: new Date().toISOString()
      };

      setPOData(mockPOData);

      // Check for mismatches
      const foundMismatches: string[] = [];
      if (mockPOData.quantity !== truck.quantity) {
        foundMismatches.push("quantity");
      }
      if (mockPOData.totalAmount !== truck.totalAmount) {
        foundMismatches.push("totalAmount");
      }
      if (mockPOData.rate !== truck.rate) {
        foundMismatches.push("rate");
      }
      if (mockPOData.supplierName !== truck.supplierName) {
        foundMismatches.push("supplierName");
      }
      if (mockPOData.product !== truck.product) {
        foundMismatches.push("product");
      }

      setMismatches(foundMismatches);
    }
  }, [open, truck]);

  const isFieldMismatched = (field: string) => mismatches.includes(field);

  if (!poData || !truck) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            PO Matching - {truck.vehicleNumber}
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {mismatches.length > 0 && (
            <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
              <h4 className="font-semibold text-destructive mb-2">Mismatches Detected</h4>
              <p className="text-sm text-destructive">
                The following fields don't match between the PO and truck entry:
              </p>
              <ul className="list-disc list-inside text-sm text-destructive mt-2">
                {mismatches.map((field) => (
                  <li key={field}>{field.charAt(0).toUpperCase() + field.slice(1)}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4 text-primary">Purchase Order (PO)</h3>
              <div className="space-y-4 p-4 border border-border rounded-lg">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Order ID</Label>
                  <p className="text-base font-medium">{poData.orderId}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Supplier Name</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('supplierName') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {poData.supplierName}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Product</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('product') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {poData.product}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Quantity</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('quantity') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {poData.quantity}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('rate') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    ₹{poData.rate}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('totalAmount') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    ₹{poData.totalAmount}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Expected Delivery</Label>
                  <p className="text-base font-medium">
                    {new Date(poData.expectedDeliveryDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4 text-secondary">Truck Entry</h3>
              <div className="space-y-4 p-4 border border-border rounded-lg">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Vehicle Number</Label>
                  <p className="text-base font-medium">{truck.vehicleNumber}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Supplier Name</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('supplierName') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {truck.supplierName}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Product</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('product') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {truck.product}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Quantity</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('quantity') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    {truck.quantity}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('rate') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    ₹{truck.rate}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Total Amount</Label>
                  <p className={`text-base font-medium ${isFieldMismatched('totalAmount') ? 'text-destructive bg-destructive/10 px-2 py-1 rounded' : ''}`}>
                    ₹{truck.totalAmount}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Entry Time</Label>
                  <p className="text-base font-medium">
                    {new Date(truck.entryTime).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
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