import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScanGatePassModal } from "./ScanGatePassModal";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Scan9HourModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: any) => void;
}

interface NineHourData {
  supplierName: string;
  receiverName: string;
  rate: string;
  totalAmount: string;
  senderMandiLicense: string;
  receiverMandiLicense: string;
  weight: string;
}

export function Scan9HourModal({ open, onOpenChange, onComplete, onTruckProcessed }: Scan9HourModalProps) {
  const [showGatePassModal, setShowGatePassModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const [nineHourData, setNineHourData] = useState<NineHourData>({
    supplierName: "",
    receiverName: "Agra Rollers",
    rate: "",
    totalAmount: "",
    senderMandiLicense: "",
    receiverMandiLicense: "ML123456",
    weight: ""
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Simulate API extraction
      setTimeout(() => {
        setNineHourData(prev => ({
          ...prev,
          supplierName: "Sample Supplier",
          rate: "2500",
          totalAmount: "250000",
          weight: "100000"
        }));
        toast({
          title: "9-Hour Document Scanned",
          description: "Data extracted successfully."
        });
      }, 1500);
    }
  };

  const handleValidateAndSave = () => {
    // Store 9-hour data in localStorage
    const existingData = JSON.parse(localStorage.getItem('billData') || '{}');
    localStorage.setItem('billData', JSON.stringify({...existingData, ...nineHourData}));
    
    // Show Gate Pass modal
    setShowGatePassModal(true);
  };

  const handleGatePassComplete = () => {
    setShowGatePassModal(false);
    onComplete();
  };

  return (
    <>
      <Dialog open={open && !showGatePassModal} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex justify-between items-center">
              Scan 9-Hour Document
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload 9-Hour Document</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="ninehour-upload"
                  />
                  <Label
                    htmlFor="ninehour-upload"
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
                <Select value={nineHourData.supplierName} onValueChange={(value) => setNineHourData(prev => ({...prev, supplierName: value}))}>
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
                  value={nineHourData.receiverName}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div>
                <Label htmlFor="rate">Rate</Label>
                <Input
                  id="rate"
                  value={nineHourData.rate}
                  onChange={(e) => setNineHourData(prev => ({...prev, rate: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="totalAmount">Total Amount</Label>
                <Input
                  id="totalAmount"
                  value={nineHourData.totalAmount}
                  onChange={(e) => setNineHourData(prev => ({...prev, totalAmount: e.target.value}))}
                />
              </div>

              <div>
                <Label htmlFor="senderMandiLicense">Sender Mandi License</Label>
                <Select value={nineHourData.senderMandiLicense} onValueChange={(value) => setNineHourData(prev => ({...prev, senderMandiLicense: value}))}>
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
                  value={nineHourData.receiverMandiLicense}
                  readOnly
                  className="bg-muted"
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={nineHourData.weight}
                  onChange={(e) => setNineHourData(prev => ({...prev, weight: e.target.value}))}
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

      {showGatePassModal && (
        <ScanGatePassModal
          open={showGatePassModal}
          onOpenChange={setShowGatePassModal}
          onComplete={handleGatePassComplete}
          onTruckProcessed={onTruckProcessed}
        />
      )}
    </>
  );
}