import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WeightBridgeComparisonModal } from "./WeightBridgeComparisonModal";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ScanGatePassModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: any) => void;
}

interface GatePassData {
  supplierName: string;
  receiverName: string;
  rate: string;
  totalAmount: string;
  product: string;
  vehicleNumber: string;
  weight: string;
  bag: string;
}

export function ScanGatePassModal({ open, onOpenChange, onComplete, onTruckProcessed }: ScanGatePassModalProps) {
  const [showWeightBridgeModal, setShowWeightBridgeModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const [gatePassData, setGatePassData] = useState<GatePassData>({
    supplierName: "",
    receiverName: "Agra Rollers",
    rate: "",
    totalAmount: "",
    product: "",
    vehicleNumber: "",
    weight: "",
    bag: ""
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Simulate API extraction
      setTimeout(() => {
        setGatePassData(prev => ({
          ...prev,
          supplierName: "Sample Supplier",
          rate: "2500",
          totalAmount: "250000",
          product: "Wheat",
          vehicleNumber: "UP80AB1234",
          weight: "100000",
          bag: "50"
        }));
        toast({
          title: "Gate Pass Scanned",
          description: "Data extracted successfully."
        });
      }, 1500);
    }
  };

  const handleValidateAndSave = () => {
    // Store gate pass data in localStorage
    const existingData = JSON.parse(localStorage.getItem('billData') || '{}');
    localStorage.setItem('billData', JSON.stringify({...existingData, ...gatePassData}));
    
    // Show Weight Bridge Comparison modal
    setShowWeightBridgeModal(true);
  };

  const handleWeightBridgeComplete = () => {
    setShowWeightBridgeModal(false);
    onComplete();
  };

  return (
    <>
      <Dialog open={open && !showWeightBridgeModal} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex justify-between items-center">
              Scan Gate Pass
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload Gate Pass</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="gatepass-upload"
                  />
                  <Label
                    htmlFor="gatepass-upload"
                    className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-foreground bg-primary hover:bg-primary/90"
                  >
                    Choose File
                  </Label>
                  {uploadedFile && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Uploaded: {uploadedFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplierName">Supplier Name</Label>
                <Select value={gatePassData.supplierName} onValueChange={(value) => setGatePassData(prev => ({...prev, supplierName: value}))}>
                  <SelectTrigger>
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
                  value={gatePassData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="rate">Rate</Label>
                <Input
                  id="rate"
                  value={gatePassData.rate}
                  onChange={(e) => setGatePassData(prev => ({...prev, rate: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="totalAmount">Total Amount</Label>
                <Input
                  id="totalAmount"
                  value={gatePassData.totalAmount}
                  onChange={(e) => setGatePassData(prev => ({...prev, totalAmount: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="product">Product</Label>
                <Select value={gatePassData.product} onValueChange={(value) => setGatePassData(prev => ({...prev, product: value}))}>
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
                <Label htmlFor="vehicleNumber">Vehicle Number</Label>
                <Input
                  id="vehicleNumber"
                  value={gatePassData.vehicleNumber}
                  onChange={(e) => setGatePassData(prev => ({...prev, vehicleNumber: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={gatePassData.weight}
                  onChange={(e) => setGatePassData(prev => ({...prev, weight: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="bag">Bag</Label>
                <Input
                  id="bag"
                  value={gatePassData.bag}
                  onChange={(e) => setGatePassData(prev => ({...prev, bag: e.target.value}))}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleValidateAndSave}>
                Validate and Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {showWeightBridgeModal && (
        <WeightBridgeComparisonModal
          open={showWeightBridgeModal}
          onOpenChange={setShowWeightBridgeModal}
          onComplete={handleWeightBridgeComplete}
          onTruckProcessed={onTruckProcessed}
        />
      )}
    </>
  );
}