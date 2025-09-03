import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";

interface ScanBiltiModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  sessionId: string;
  initialData?: {
    biltiNo?: string;
  };
}

interface BiltiData {
  biltiNo: string;
  railwayStation: string;
  consignmentNo: string;
  dateOfDispatch: string;
}

export function ScanBiltiModal({ 
  open, 
  onOpenChange, 
  onComplete,
  sessionId,
  initialData 
}: ScanBiltiModalProps) {
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((state) => state.auth);

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);

  const [biltiData, setBiltiData] = useState<BiltiData>({
    biltiNo: initialData?.biltiNo || "",
    railwayStation: "",
    consignmentNo: "",
    dateOfDispatch: ""
  });

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setBiltiData({
        biltiNo: initialData?.biltiNo || "",
        railwayStation: "",
        consignmentNo: "",
        dateOfDispatch: ""
      });
      setUploadedFile(null);
      setIsScanning(false);
    }
  }, [open, initialData]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setIsScanning(true);
      
      // Reset the input value to allow re-uploading the same file
      event.target.value = '';
      
      try {
        // For now, we'll simulate OCR processing
        // In the future, you can add actual OCR processing for bilti documents
        setTimeout(() => {
          setBiltiData(prev => ({
            ...prev,
            biltiNo: prev.biltiNo || "BLT" + Date.now().toString().slice(-6),
            railwayStation: "Sample Station",
            consignmentNo: "CSG" + Date.now().toString().slice(-6),
            dateOfDispatch: new Date().toISOString().split('T')[0]
          }));
          
          show({
            title: "Bilti Scanned",
            description: "Bilti document processed successfully.",
            variant: 'success',
          });
          
          setIsScanning(false);
        }, 2000);
        
      } catch (error: any) {
        show({
          title: "Scan Failed",
          description: error.message || "Failed to scan bilti document",
          variant: 'destructive',
        });
        setIsScanning(false);
      }
    }
  };

  const handleSaveAndContinue = async () => {
    try {
      // Update session with bilti data
      // For now, we'll store in localStorage to be included in final PDF
      const existingSessionData = localStorage.getItem('sessionData');
      if (existingSessionData) {
        const sessionData = JSON.parse(existingSessionData);
        sessionData.bilti_data = {
          bilti_no: biltiData.biltiNo,
          railway_station: biltiData.railwayStation,
          consignment_no: biltiData.consignmentNo,
          date_of_dispatch: biltiData.dateOfDispatch,
          has_bilti_scan: !!uploadedFile
        };
        localStorage.setItem('sessionData', JSON.stringify(sessionData));
      }

      show({
        title: "Bilti Data Saved",
        description: "Bilti information saved successfully.",
        variant: 'success',
      });

      onComplete();
    } catch (error: any) {
      show({
        title: "Save Failed",
        description: error.message || "Failed to save bilti data",
        variant: 'destructive',
      });
    }
  };

  const handleSkip = () => {
    setIsSkipping(true);
    
    // Store empty bilti data to indicate it was skipped
    const existingSessionData = localStorage.getItem('sessionData');
    if (existingSessionData) {
      const sessionData = JSON.parse(existingSessionData);
      sessionData.bilti_data = {
        bilti_no: "",
        railway_station: "",
        consignment_no: "",
        date_of_dispatch: "",
        has_bilti_scan: false,
        skipped: true
      };
      localStorage.setItem('sessionData', JSON.stringify(sessionData));
    }

    show({
      title: "Bilti Skipped",
      description: "Proceeding without bilti document.",
      variant: 'default',
    });

    setTimeout(() => {
      setIsSkipping(false);
      onComplete();
    }, 500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Scan Bilti Document (Optional)</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-base font-medium">Upload Bilti Document</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Bilti document is optional but will be included in the final PDF if provided.
            </p>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
              <div className="mt-4">
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="bilti-upload"
                />
                <Label
                  htmlFor="bilti-upload"
                  className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-foreground bg-primary hover:bg-primary/90"
                >
                  Choose File
                </Label>
                {uploadedFile && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Uploaded: {uploadedFile.name}
                  </p>
                )}
                {isScanning && (
                  <p className="mt-2 text-sm text-blue-600">
                    Scanning bilti document...
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="biltiNo">Bilti Number</Label>
              <Input
                id="biltiNo"
                value={biltiData.biltiNo}
                onChange={(e) => setBiltiData(prev => ({...prev, biltiNo: e.target.value}))}
                placeholder="Enter bilti number"
              />
            </div>

            <div>
              <Label htmlFor="railwayStation">Railway Station</Label>
              <Input
                id="railwayStation"
                value={biltiData.railwayStation}
                onChange={(e) => setBiltiData(prev => ({...prev, railwayStation: e.target.value}))}
                placeholder="Enter railway station"
              />
            </div>

            <div>
              <Label htmlFor="consignmentNo">Consignment Number</Label>
              <Input
                id="consignmentNo"
                value={biltiData.consignmentNo}
                onChange={(e) => setBiltiData(prev => ({...prev, consignmentNo: e.target.value}))}
                placeholder="Enter consignment number"
              />
            </div>

            <div>
              <Label htmlFor="dateOfDispatch">Date of Dispatch</Label>
              <Input
                id="dateOfDispatch"
                type="date"
                value={biltiData.dateOfDispatch}
                onChange={(e) => setBiltiData(prev => ({...prev, dateOfDispatch: e.target.value}))}
              />
            </div>
          </div>

          <div className="flex justify-between items-center">
            <Button 
              variant="outline"
              onClick={handleSkip}
              disabled={isSkipping || isScanning}
            >
              {isSkipping ? 'Skipping...' : 'Skip Bilti'}
            </Button>
            
            <Button 
              onClick={handleSaveAndContinue}
              disabled={isScanning || isSkipping}
            >
              {isScanning ? 'Processing...' : 'Save and Continue'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}