import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Camera, Upload } from "lucide-react";
import { CameraCaptureModal } from "@/components/modals/CameraCaptureModal";

interface ScannerInputProps {
  onImageCaptured: (file: File) => void;
  isProcessing?: boolean;
  label?: string;
  acceptedFormats?: string;
  className?: string;
}

export function ScannerInput({
  onImageCaptured,
  isProcessing = false,
  label = "Scan Document",
  acceptedFormats = ".pdf,.jpg,.jpeg,.png",
  className = ""
}: ScannerInputProps) {
  const [showCameraModal, setShowCameraModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCameraCapture = (file: File) => {
    onImageCaptured(file);
    setShowCameraModal(false);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageCaptured(file);
      // Reset input
      event.target.value = '';
    }
  };

  return (
    <>
      <div className={`space-y-4 ${className}`}>
        <Label className="text-base font-medium">{label}</Label>

        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center space-y-4">
          <div className="flex justify-center space-x-4">
            <Camera className="h-12 w-12 text-muted-foreground" />
            <Upload className="h-12 w-12 text-muted-foreground" />
          </div>

          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Scan document with camera or upload file
            </p>

            <div className="flex justify-center space-x-3">
              <Button
                type="button"
                onClick={() => setShowCameraModal(true)}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <Camera className="h-4 w-4" />
                <span>Scan with Camera</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <Upload className="h-4 w-4" />
                <span>Upload File</span>
              </Button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept={acceptedFormats}
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        open={showCameraModal}
        onOpenChange={setShowCameraModal}
        onImageCaptured={handleCameraCapture}
        title={`${label} - Camera`}
        description="Position the document within the frame and capture"
        acceptedFormats={acceptedFormats}
      />
    </>
  );
}