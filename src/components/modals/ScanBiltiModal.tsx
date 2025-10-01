import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload } from "lucide-react";
import { ScannerInput } from "@/components/ScannerInput";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast-redux";

interface ScanBiltiModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  sessionId: string;
  initialData?: {
    biltiNo?: string;
  };
}

export function ScanBiltiModal({ 
  open, 
  onOpenChange, 
  onComplete,
  sessionId,
  initialData 
}: ScanBiltiModalProps) {
  const { show } = useToast();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleDocumentCapture = async (file: File) => {
    setUploadedFile(file);
    setIsUploading(true);
    
    try {
      // Convert file to base64 for storage (this will be included in PDF)
      const fileBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Store bilti data with file content
      const existingSessionData = localStorage.getItem('sessionData');
      if (existingSessionData) {
        const sessionData = JSON.parse(existingSessionData);
        sessionData.bilti_data = {
          bilti_no: "", // No manual data entry - file only
          railway_station: "",
          consignment_no: "",
          date_of_dispatch: "",
          has_bilti_scan: true,
          skipped: false,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          file_data: fileBase64 // Base64 encoded file for PDF inclusion
        };
        localStorage.setItem('sessionData', JSON.stringify(sessionData));
      }

      show({
        title: "Bilti Uploaded",
        description: `Bilti document "${file.name}" uploaded successfully and will be included in PDF.`,
        variant: 'success',
      });

      setTimeout(() => {
        setIsUploading(false);
        onComplete();
      }, 1000);
    } catch (error: any) {
      console.error("Bilti upload error:", error);
      show({
        title: "Upload Failed", 
        description: error.message || "Failed to upload bilti document",
        variant: 'destructive',
      });
      setIsUploading(false);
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
    <>
      <Dialog open={open} onOpenChange={(newOpen) => {
        if (!newOpen) {
          // Show confirmation dialog instead of closing directly
          setShowCloseConfirm(true);
        } else {
          onOpenChange(newOpen);
        }
      }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Scan Bilti Document (Optional)</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-center py-4">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
              <Upload className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Bilti Document (Optional)
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Upload bilti document to include in the PDF, or skip this step.
            </p>
          </div>

          {/* Scanner Input Section */}
          <ScannerInput
            onImageCaptured={handleDocumentCapture}
            isProcessing={isUploading}
            label="Scan Bilti Document (Optional)"
            acceptedFormats=".pdf,.jpg,.jpeg,.png"
          />

          {/* Skip Button */}
          <div className="flex justify-center pt-4">
            <Button 
              variant="outline"
              onClick={handleSkip}
              disabled={isSkipping || isUploading}
              className="w-full max-w-xs"
            >
              {isSkipping ? 'Skipping...' : 'Skip Bilti'}
            </Button>
          </div>
        </div>
      </DialogContent>
      </Dialog>

      {/* Close Confirmation Dialog */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Bilti Scanner?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close this window? Any uploaded document will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onOpenChange(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}