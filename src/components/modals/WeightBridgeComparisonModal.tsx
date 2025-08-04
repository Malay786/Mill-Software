import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface WeightBridgeComparisonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: any) => void;
}

interface ComparisonData {
  supplierName: string;
  receiverName: string;
  product: string;
  quantity: string;
  bag: string;
  hsnCode: string;
  rate: string;
  totalAmount: string;
  scannedWeight: string;
  grossWeight: string;
  vehicleNumber: string;
  senderGST: string;
  receiverGST: string;
  state: string;
  senderMandiLicense: string;
  receiverMandiLicense: string;
}

export function WeightBridgeComparisonModal({ 
  open, 
  onOpenChange, 
  onComplete, 
  onTruckProcessed 
}: WeightBridgeComparisonModalProps) {
  const [comparisonData, setComparisonData] = useState<ComparisonData>({
    supplierName: "",
    receiverName: "Agra Rollers",
    product: "",
    quantity: "",
    bag: "",
    hsnCode: "",
    rate: "",
    totalAmount: "",
    scannedWeight: "",
    grossWeight: "",
    vehicleNumber: "",
    senderGST: "",
    receiverGST: "09AABCA1234E1Z5",
    state: "",
    senderMandiLicense: "",
    receiverMandiLicense: "ML123456"
  });

  const [hasMismatch, setHasMismatch] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Load data from localStorage
    const billData = localStorage.getItem('billData');
    if (billData) {
      const data = JSON.parse(billData);
      setComparisonData(prev => ({
        ...prev,
        ...data
      }));
      
      // Check for mismatches (simulate)
      const mismatchDetected = Math.random() > 0.7; // 30% chance of mismatch
      setHasMismatch(mismatchDetected);
    }
  }, []);

  const handleDiscardAndGoToStep1 = () => {
    localStorage.removeItem('billData');
    toast({
      title: "Data Discarded",
      description: "Returning to step 1."
    });
    onOpenChange(false);
    onComplete();
  };

  const handleFinalSave = () => {
    // Create final truck entry
    const truckEntry = {
      id: Date.now().toString(),
      ...comparisonData,
      entryTime: new Date().toISOString(),
      quantity: parseFloat(comparisonData.quantity) || 0,
      bag: parseFloat(comparisonData.bag) || 0,
      rate: parseFloat(comparisonData.rate) || 0,
      grossWeight: parseFloat(comparisonData.grossWeight) || 0,
      scannedWeight: parseFloat(comparisonData.scannedWeight) || 0,
      totalAmount: parseFloat(comparisonData.totalAmount) || 0
    };

    // Clear localStorage
    localStorage.removeItem('billData');
    
    // Call the callback to add truck to table
    onTruckProcessed(truckEntry);
    
    toast({
      title: "Success",
      description: "Truck In completed successfully."
    });
    
    onOpenChange(false);
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            Weight Bridge Comparison
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="supplierName">Supplier Name</Label>
              <Select 
                value={comparisonData.supplierName} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, supplierName: value}))}
              >
                <SelectTrigger className={hasMismatch && comparisonData.supplierName ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sample Supplier">Sample Supplier</SelectItem>
                  <SelectItem value="ABC Corp">ABC Corp</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="receiverName">Receiver Name</Label>
              <Input
                id="receiverName"
                value={comparisonData.receiverName}
                readOnly
                className="bg-muted"
              />
            </div>

            <div>
              <Label htmlFor="product">Product</Label>
              <Select 
                value={comparisonData.product} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, product: value}))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Wheat">Wheat</SelectItem>
                  <SelectItem value="Rice">Rice</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                value={comparisonData.quantity}
                onChange={(e) => setComparisonData(prev => ({...prev, quantity: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="bag">Bag</Label>
              <Input
                id="bag"
                value={comparisonData.bag}
                onChange={(e) => setComparisonData(prev => ({...prev, bag: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="hsnCode">HSN Code</Label>
              <Select 
                value={comparisonData.hsnCode} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, hsnCode: value}))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select HSN code" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1001">1001 - Wheat</SelectItem>
                  <SelectItem value="1006">1006 - Rice</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="rate">Rate</Label>
              <Input
                id="rate"
                value={comparisonData.rate}
                onChange={(e) => setComparisonData(prev => ({...prev, rate: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="totalAmount">Total Amount</Label>
              <Input
                id="totalAmount"
                value={comparisonData.totalAmount}
                onChange={(e) => setComparisonData(prev => ({...prev, totalAmount: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="scannedWeight">Scanned Weight</Label>
              <Input
                id="scannedWeight"
                value={comparisonData.scannedWeight}
                onChange={(e) => setComparisonData(prev => ({...prev, scannedWeight: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="grossWeight">Gross Weight of Truck</Label>
              <Input
                id="grossWeight"
                value={comparisonData.grossWeight}
                onChange={(e) => setComparisonData(prev => ({...prev, grossWeight: e.target.value}))}
                placeholder="Enter gross weight"
              />
            </div>

            <div>
              <Label htmlFor="vehicleNumber">Vehicle Number</Label>
              <Input
                id="vehicleNumber"
                value={comparisonData.vehicleNumber}
                onChange={(e) => setComparisonData(prev => ({...prev, vehicleNumber: e.target.value}))}
              />
            </div>

            <div>
              <Label htmlFor="senderGST">Sender GST</Label>
              <Select 
                value={comparisonData.senderGST} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, senderGST: value}))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select GST" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="09AABCA1234E1Z1">09AABCA1234E1Z1</SelectItem>
                  <SelectItem value="27AABCA1234E1Z2">27AABCA1234E1Z2</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="receiverGST">Receiver GST</Label>
              <Input
                id="receiverGST"
                value={comparisonData.receiverGST}
                readOnly
                className="bg-muted"
              />
            </div>

            <div>
              <Label htmlFor="state">State</Label>
              <Select 
                value={comparisonData.state} 
                onValueChange={(value) => setComparisonData(prev => ({...prev, state: value}))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UP">UP</SelectItem>
                  <SelectItem value="xUP">xUP</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {comparisonData.state === "UP" && (
              <>
                <div>
                  <Label htmlFor="senderMandiLicense">Sender Mandi License</Label>
                  <Select 
                    value={comparisonData.senderMandiLicense} 
                    onValueChange={(value) => setComparisonData(prev => ({...prev, senderMandiLicense: value}))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select license" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ML001">ML001</SelectItem>
                      <SelectItem value="ML002">ML002</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="receiverMandiLicense">Receiver Mandi License</Label>
                  <Input
                    id="receiverMandiLicense"
                    value={comparisonData.receiverMandiLicense}
                    readOnly
                    className="bg-muted"
                  />
                </div>
              </>
            )}
          </div>

          {hasMismatch && (
            <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
              <p className="text-destructive font-medium">
                Mismatches detected in the data. Please review and correct before proceeding.
              </p>
            </div>
          )}

          <div className="flex justify-between">
            {hasMismatch && (
              <Button variant="destructive" onClick={handleDiscardAndGoToStep1}>
                Discard and Go to Step 1
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleFinalSave}>
                Final Save
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}