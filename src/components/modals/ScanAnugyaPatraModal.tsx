import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WeightBridgeComparisonModal } from "./WeightBridgeComparisonModal";
import { Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { useAppSelector } from "@/store/hooks";
import {
  useScanAnuyogPatraDocumentMutation,
  useValidateAnuyogPatraDocumentMutation,
  useSaveAnuyogPatraDocumentMutation,
  DocumentUploadRequest,
} from "@/store/api";

interface ScanAnugyaPatraModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  onTruckProcessed: (truck: { id?: string; vehicleNumber?: string }) => void;
  sessionId?: string;
}

export function ScanAnugyaPatraModal({ open, onOpenChange, onComplete, onTruckProcessed, sessionId }: ScanAnugyaPatraModalProps) {
  const [showWeightBridgeModal, setShowWeightBridgeModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionId || "");
  const [isScanning, setIsScanning] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { show } = useToast();
  const { user: currentUser } = useAppSelector((s) => s.auth);

  const [scanAnuyog, { isLoading: scanLoading }] = useScanAnuyogPatraDocumentMutation();
  const [validateAnuyog, { isLoading: validateLoading }] = useValidateAnuyogPatraDocumentMutation();
  const [saveAnuyog, { isLoading: saveLoading }] = useSaveAnuyogPatraDocumentMutation();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    setIsScanning(true);
    try {
      const payload: DocumentUploadRequest = {
        image: file,
        session_id: currentSessionId,
        document_type: 'ANUYOG_PATRA',
      };
      const res = await scanAnuyog(payload).unwrap();
      if (res?.success) {
        const newSessionId = res.data?.session_id;
        if (newSessionId) setCurrentSessionId(newSessionId);
        show({ title: "Anuyog Patra Scanned", description: "Data extracted successfully.", variant: 'success' });
      } else {
        show({ title: "Scan Failed", description: res?.error || "Failed to scan Anuyog Patra", variant: 'destructive' });
      }
    } catch (e: any) {
      show({ title: "Scan Failed", description: e?.data?.error || "Failed to scan Anuyog Patra", variant: 'destructive' });
    } finally {
      setIsScanning(false);
    }
  };

  const handleValidateAndSave = async () => {
    if (!currentSessionId) {
      show({ title: "Session Error", description: "No session ID. Please scan the document first.", variant: 'destructive' });
      return;
    }
    setIsValidating(true);
    try {
      // Backend accepts form data with session_id and validated_by (validation_data optional)
      const vRes = await validateAnuyog({ session_id: currentSessionId, validated_by: currentUser?.user_id || "" }).unwrap();
      if (!vRes?.success) {
        show({ title: "Validation Failed", description: vRes?.error || "Failed to validate Anuyog Patra", variant: 'destructive' });
        setIsValidating(false);
        return;
      }
      setIsValidating(false);

      setIsSaving(true);
      // Save supports extracted_data[...] and confidence_score
      const sRes = await saveAnuyog({ session_id: currentSessionId, validated_by: currentUser?.user_id || "", extracted_data: {}, confidence_score: 90.0 } as any).unwrap();
      if (sRes?.success) {
        show({ title: "Saved", description: "Anuyog Patra data saved successfully.", variant: 'success' });
        setShowWeightBridgeModal(true);
      } else {
        show({ title: "Save Failed", description: sRes?.error || "Failed to save Anuyog Patra", variant: 'destructive' });
      }
    } catch (e: any) {
      show({ title: "Operation Failed", description: e?.data?.error || "Failed to validate/save Anuyog Patra", variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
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
            <DialogTitle>Scan Anuyog Patra</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Upload Anuyog Patra</Label>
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
                  {isScanning && (
                    <p className="mt-2 text-sm text-blue-600">Scanning document...</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleValidateAndSave} disabled={isValidating || isSaving || !currentSessionId || !uploadedFile}>
                {isValidating ? 'Validating...' : isSaving ? 'Saving...' : 'Validate and Save'}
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
          sessionId={currentSessionId}
        />
      )}
    </>
  );
}