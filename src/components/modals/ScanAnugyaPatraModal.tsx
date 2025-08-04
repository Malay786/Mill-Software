import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WeightBridgeComparisonModal } from "./WeightBridgeComparisonModal";
import { Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ScanAnugyaPatraModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: any) => void;
}

export function ScanAnugyaPatraModal({ open, onOpenChange, onComplete, onTruckProcessed }: ScanAnugyaPatraModalProps) {
  const [showWeightBridgeModal, setShowWeightBridgeModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Simulate API extraction
      setTimeout(() => {
        toast({
          title: "Anugya Patra Scanned",
          description: "Data extracted successfully."
        });
      }, 1500);
    }
  };

  const handleValidateAndSave = () => {
    // Store anugya patra data in localStorage
    const existingData = JSON.parse(localStorage.getItem('billData') || '{}');
    localStorage.setItem('billData', JSON.stringify({...existingData, anugyaPatraScanned: true}));
    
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
              Scan Anugya Patra
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload Anugya Patra</Label>
              <div className="mt-2 border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4">
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="anugya-upload"
                  />
                  <Label
                    htmlFor="anugya-upload"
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