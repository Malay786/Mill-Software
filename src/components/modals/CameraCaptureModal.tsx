import { useState, useRef, useCallback, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Camera, X, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";

interface CameraCaptureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImageCaptured: (file: File) => void;
  title?: string;
  description?: string;
  acceptedFormats?: string;
}

export function CameraCaptureModal({
  open,
  onOpenChange,
  onImageCaptured,
  title = "Camera Capture",
  description = "Position document within the frame and capture",
  acceptedFormats = ".pdf,.jpg,.jpeg,.png"
}: CameraCaptureModalProps) {
  const { show } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    try {
      setIsScanning(true);

      // Get available video devices
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');

      console.log('Available video devices:', videoDevices);

      // Try to find a scanner device first (usually has 'scanner' in the label)
      const scannerDevice = videoDevices.find(device =>
        device.label.toLowerCase().includes('scanner') ||
        device.label.toLowerCase().includes('document')
      );

      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: scannerDevice ? { exact: scannerDevice.deviceId } : undefined,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: scannerDevice ? undefined : 'environment' // Use back camera if no scanner found
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }

      show({
        title: "Camera Started",
        description: scannerDevice
          ? `Using scanner: ${scannerDevice.label}`
          : "Using default camera. Position document in frame and click capture.",
        variant: 'success',
      });

    } catch (error: any) {
      console.error('Error accessing camera:', error);
      setIsScanning(false);
      show({
        title: "Camera Access Failed",
        description: "Could not access camera. Please check permissions or use file upload instead.",
        variant: 'destructive',
      });
    }
  }, [show]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsScanning(false);
  }, [stream]);

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw the video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob and create file
    canvas.toBlob((blob) => {
      if (blob) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const file = new File([blob], `scanned-document-${timestamp}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });

        // Show preview
        const imageUrl = URL.createObjectURL(blob);
        setCapturedImage(imageUrl);

        // Stop camera
        stopCamera();

        show({
          title: "Document Captured",
          description: "Document has been scanned successfully.",
          variant: 'success',
        });
      }
    }, 'image/jpeg', 0.9);
  }, [show, stopCamera]);

  const handleConfirmCapture = () => {
    if (capturedImage) {
      // Convert the captured image back to a file
      fetch(capturedImage)
        .then(res => res.blob())
        .then(blob => {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const file = new File([blob], `scanned-document-${timestamp}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          onImageCaptured(file);
          onOpenChange(false);
        });
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };


  const handleModalClose = () => {
    stopCamera();
    setCapturedImage(null);
    onOpenChange(false);
  };

  // Auto-start camera when modal opens
  useEffect(() => {
    if (open && !isScanning && !capturedImage) {
      startCamera();
    }
  }, [open, isScanning, capturedImage, startCamera]);

  // Cleanup when modal closes
  useEffect(() => {
    if (!open) {
      stopCamera();
      setCapturedImage(null);
    }
  }, [open, stopCamera]);

  return (
    <Dialog open={open} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-7xl w-[95vw] h-[95vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-4 md:px-6 pt-4 md:pt-6 pb-3 md:pb-4 border-b flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg md:text-xl">
            <Camera className="h-5 w-5" />
            {title}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{description}</p>
        </DialogHeader>

        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {/* Camera/Preview Area */}
          <div className="flex-1 flex items-center justify-center bg-black p-3 md:p-6 min-h-0">
            {isScanning && (
              <div className="relative w-full h-full max-w-5xl max-h-full">
                <video
                  ref={videoRef}
                  className="w-full h-full object-contain rounded-lg"
                  autoPlay
                  playsInline
                  muted
                />

                {/* Overlay guide */}
                <div className="absolute inset-4 md:inset-8 border-2 md:border-4 border-white border-dashed rounded-lg pointer-events-none">
                  <div className="absolute top-2 md:top-4 left-2 md:left-4 text-white text-xs md:text-sm bg-black bg-opacity-75 px-2 md:px-3 py-1 md:py-2 rounded-lg">
                    Position document within frame
                  </div>
                </div>
              </div>
            )}

            {capturedImage && (
              <div className="relative w-full h-full max-w-5xl max-h-full">
                <img
                  src={capturedImage}
                  alt="Captured document"
                  className="w-full h-full object-contain rounded-lg border-2 md:border-4 border-green-500"
                />
                <div className="absolute top-2 md:top-4 left-2 md:left-4 text-white text-xs md:text-sm bg-green-600 bg-opacity-90 px-2 md:px-3 py-1 md:py-2 rounded-lg">
                  Document captured successfully
                </div>
              </div>
            )}

            {!isScanning && !capturedImage && (
              <div className="text-center space-y-4 md:space-y-6">
                <div className="flex justify-center">
                  <Camera className="h-16 w-16 md:h-24 md:w-24 text-gray-400" />
                </div>
                <div className="space-y-2 md:space-y-4">
                  <p className="text-white text-base md:text-lg">Camera is starting...</p>
                  <p className="text-gray-300 text-sm md:text-base">Please wait while we access your camera</p>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="border-t bg-background p-3 md:p-6 flex-shrink-0">
            <div className="flex justify-center items-center gap-2 md:gap-4 flex-wrap">
              {isScanning && (
                <Button
                  size="default"
                  onClick={captureImage}
                  className="flex items-center gap-2 px-4 md:px-8 md:text-base"
                >
                  <Camera className="h-4 w-4 md:h-5 md:w-5" />
                  <span className="hidden sm:inline">Capture Document</span>
                  <span className="sm:hidden">Capture</span>
                </Button>
              )}

              {capturedImage && (
                <>
                  <Button
                    size="default"
                    onClick={handleConfirmCapture}
                    className="flex items-center gap-2 px-4 md:px-8 bg-green-600 hover:bg-green-700"
                  >
                    <span className="hidden sm:inline">Use This Image</span>
                    <span className="sm:hidden">Use Image</span>
                  </Button>

                  <Button
                    size="default"
                    variant="outline"
                    onClick={retakePhoto}
                    className="flex items-center gap-2 px-3 md:px-4"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span className="hidden sm:inline">Retake Photo</span>
                    <span className="sm:hidden">Retake</span>
                  </Button>
                </>
              )}

              <Button
                size="default"
                variant="destructive"
                onClick={handleModalClose}
                className="flex items-center gap-2 px-3 md:px-4"
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
            </div>
          </div>
        </div>


        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
      </DialogContent>
    </Dialog>
  );
}