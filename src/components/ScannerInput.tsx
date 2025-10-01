import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Camera, Upload, X, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";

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
  const { show } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setCapturedImage(null);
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

        // Call the callback with the file
        onImageCaptured(file);

        show({
          title: "Document Captured",
          description: "Document has been scanned successfully.",
          variant: 'success',
        });
      }
    }, 'image/jpeg', 0.9);
  }, [onImageCaptured, show, stopCamera]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageCaptured(file);
      // Reset input
      event.target.value = '';
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <Label className="text-base font-medium">{label}</Label>
      
      {!isScanning && !capturedImage && (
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
                onClick={startCamera}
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
      )}

      {isScanning && (
        <div className="border-2 border-primary rounded-lg overflow-hidden">
          <div className="relative">
            <video
              ref={videoRef}
              className="w-full h-64 object-cover bg-black"
              autoPlay
              playsInline
              muted
            />
            
            {/* Overlay guide */}
            <div className="absolute inset-4 border-2 border-white border-dashed rounded-lg pointer-events-none">
              <div className="absolute top-2 left-2 text-white text-xs bg-black bg-opacity-50 px-2 py-1 rounded">
                Position document within frame
              </div>
            </div>
          </div>
          
          <div className="p-4 bg-background border-t">
            <div className="flex justify-center space-x-3">
              <Button
                type="button"
                onClick={captureImage}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <Camera className="h-4 w-4" />
                <span>Capture</span>
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={stopCamera}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {capturedImage && (
        <div className="border-2 border-green-500 rounded-lg overflow-hidden">
          <img
            src={capturedImage}
            alt="Captured document"
            className="w-full h-64 object-cover"
          />
          
          <div className="p-4 bg-background border-t">
            <div className="flex justify-center space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={retakePhoto}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Retake</span>
              </Button>
              
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Different File</span>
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
      )}

      {isProcessing && (
        <div className="text-center py-4">
          <div className="inline-flex items-center space-x-2 text-blue-600">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
            <span className="text-sm">Processing document...</span>
          </div>
        </div>
      )}

      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
