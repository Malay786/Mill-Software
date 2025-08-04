import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Scan9HourModal } from "./Scan9HourModal";
import { ScanAnugyaPatraModal } from "./ScanAnugyaPatraModal";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ScanBillModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTruckProcessed: (truck: any) => void;
}

interface BillData {
  supplierName: string;
  receiverName: string;
  quantity: string;
  bag: string;
  hsnCode: string;
  rate: string;
  valueOfSupply: string;
  product: string;
  vehicleNumber: string;
  senderGST: string;
  receiverGST: string;
  state: string;
  scannedWeight: string;
}

export function ScanBillModal({ open, onOpenChange, onTruckProcessed }: ScanBillModalProps) {
  const [showNextModal, setShowNextModal] = useState(false);
  const [modalType, setModalType] = useState<"9hour" | "anugya">("9hour");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [stateError, setStateError] = useState("");
  const { toast } = useToast();

  const [billData, setBillData] = useState<BillData>({
    supplierName: "",
    receiverName: "Agra Rollers",
    quantity: "",
    bag: "",
    hsnCode: "",
    rate: "",
    valueOfSupply: "",
    product: "",
    vehicleNumber: "",
    senderGST: "",
    receiverGST: "09AABCA1234E1Z5",
    state: "",
    scannedWeight: ""
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Simulate API extraction
      setTimeout(() => {
        setBillData(prev => ({
          ...prev,
          supplierName: "Sample Supplier",
          quantity: "100",
          bag: "50",
          rate: "2500",
          product: "Wheat",
          vehicleNumber: "UP80AB1234"
        }));
        toast({
          title: "Document Scanned",
          description: "Data extracted successfully from the bill."
        });
      }, 1500);
    }
  };

  const handleValidateAndSave = () => {
    if (!billData.state) {
      setStateError("State is required.");
      return;
    }
    
    setStateError("");
    
    // Store in localStorage
    localStorage.setItem('billData', JSON.stringify(billData));
    
    // Show next modal based on state
    if (billData.state === "UP") {
      setModalType("9hour");
    } else {
      setModalType("anugya");
    }
    setShowNextModal(true);
  };

  const handleModalClose = () => {
    setBillData({
      supplierName: "",
      receiverName: "Agra Rollers",
      quantity: "",
      bag: "",
      hsnCode: "",
      rate: "",
      valueOfSupply: "",
      product: "",
      vehicleNumber: "",
      senderGST: "",
      receiverGST: "09AABCA1234E1Z5",
      state: "",
      scannedWeight: ""
    });
    setUploadedFile(null);
    setStateError("");
    onOpenChange(false);
  };

  const handleNextModalComplete = () => {
    setShowNextModal(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open && !showNextModal} onOpenChange={handleModalClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex justify-between items-center">
              Scan Bill Document
              <Button variant="ghost" size="sm" onClick={handleModalClose}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload Bill Document</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="bill-upload"
                  />
                  <Label
                    htmlFor="bill-upload"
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
                <Select value={billData.supplierName} onValueChange={(value) => setBillData(prev => ({...prev, supplierName: value}))}>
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
                  value={billData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  value={billData.quantity}
                  onChange={(e) => setBillData(prev => ({...prev, quantity: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="bag">Bag</Label>
                <Input
                  id="bag"
                  value={billData.bag}
                  onChange={(e) => setBillData(prev => ({...prev, bag: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="hsnCode">HSN Code</Label>
                <Select value={billData.hsnCode} onValueChange={(value) => setBillData(prev => ({...prev, hsnCode: value}))}>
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
                  value={billData.rate}
                  onChange={(e) => setBillData(prev => ({...prev, rate: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="valueOfSupply">Value of Supply</Label>
                <Input
                  id="valueOfSupply"
                  value={billData.valueOfSupply}
                  onChange={(e) => setBillData(prev => ({...prev, valueOfSupply: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="product">Product</Label>
                <Select value={billData.product} onValueChange={(value) => setBillData(prev => ({...prev, product: value}))}>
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
                  value={billData.vehicleNumber}
                  onChange={(e) => setBillData(prev => ({...prev, vehicleNumber: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="senderGST">Sender GST</Label>
                <Select value={billData.senderGST} onValueChange={(value) => setBillData(prev => ({...prev, senderGST: value}))}>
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
                  value={billData.receiverGST}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="state">State</Label>
                <Select value={billData.state} onValueChange={(value) => setBillData(prev => ({...prev, state: value}))}>
                  <SelectTrigger className={stateError ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UP">UP</SelectItem>
                    <SelectItem value="xUP">xUP</SelectItem>
                  </SelectContent>
                </Select>
                {stateError && (
                  <p className="text-sm text-destructive mt-1">{stateError}</p>
                )}
              </div>

              <div>
                <Label htmlFor="scannedWeight">Scanned Weight</Label>
                <Input
                  id="scannedWeight"
                  value={billData.scannedWeight}
                  onChange={(e) => setBillData(prev => ({...prev, scannedWeight: e.target.value}))}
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

      {showNextModal && modalType === "9hour" && (
        <Scan9HourModal
          open={showNextModal}
          onOpenChange={setShowNextModal}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
        />
      )}

      {showNextModal && modalType === "anugya" && (
        <ScanAnugyaPatraModal
          open={showNextModal}
          onOpenChange={setShowNextModal}
          onComplete={handleNextModalComplete}
          onTruckProcessed={onTruckProcessed}
        />
      )}
    </>
  );
}