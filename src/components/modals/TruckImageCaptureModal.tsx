import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Camera, 
  CameraOff, 
  RotateCcw, 
  Check, 
  X, 
  Upload,
  AlertCircle,
  Truck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
import { cameraService, type CameraDevice } from "@/services/cameraService";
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

interface TruckImageCaptureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  sessionId?: string;
  vehicleNumber?: string;
  onImageCaptured?: (imageFile: File) => void;
}

export function TruckImageCaptureModal({
  open,
  onOpenChange,
  onComplete,
  sessionId,
  vehicleNumber,
  onImageCaptured,
}: TruckImageCaptureModalProps) {
  const { show } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const capturedImageRef = useRef<HTMLImageElement>(null);

  // Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [availableCameras, setAvailableCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedImageBlob, setCapturedImageBlob] = useState<Blob | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  // Initialize camera when modal opens
  useEffect(() => {
    if (open) {
      initializeCamera();
    } else {
      cleanupCamera();
    }

    return () => {
      cleanupCamera();
    };
  }, [open]);

  const initializeCamera = async () => {
    try {
      if (!cameraService.isSupported()) {
        show({
          title: "Camera Not Supported",
          description: "Camera access is not supported in this browser. Please use a modern browser.",
          variant: 'destructive',
        });
        return;
      }

      // Get available cameras
      const cameras = await cameraService.getAvailableCameras();
      setAvailableCameras(cameras);

      // Auto-select rear camera if available, otherwise first camera
      const rearCamera = cameras.find(camera => 
        camera.label.toLowerCase().includes('back') || 
        camera.label.toLowerCase().includes('rear') ||
        camera.label.toLowerCase().includes('environment')
      );
      const defaultCamera = rearCamera || cameras[0];

      if (defaultCamera) {
        setSelectedCameraId(defaultCamera.deviceId);
        await startCamera(defaultCamera.deviceId);
      }
    } catch (error: any) {
      console.error('Failed to initialize camera:', error);
      show({
        title: "Camera Access Failed",
        description: error.message || "Failed to access camera. Please check permissions.",
        variant: 'destructive',
      });
    }
  };

  const startCamera = async (deviceId?: string) => {
    if (!videoRef.current) return;

    setIsStartingCamera(true);
    try {
      await cameraService.startCamera(videoRef.current, deviceId);
      setIsCameraActive(true);
    } catch (error: any) {
      console.error('Failed to start camera:', error);
      show({
        title: "Camera Start Failed",
        description: error.message || "Failed to start camera",
        variant: 'destructive',
      });
    } finally {
      setIsStartingCamera(false);
    }
  };

  const stopCamera = async () => {
    await cameraService.stopCamera();
    setIsCameraActive(false);
  };

  const cleanupCamera = async () => {
    await cameraService.stopCamera();
    setIsCameraActive(false);
    setCapturedImage(null);
    setCapturedImageBlob(null);
  };

  const handleCameraChange = async (deviceId: string) => {
    setSelectedCameraId(deviceId);
    if (isCameraActive) {
      await startCamera(deviceId);
    }
  };

  const captureImage = async () => {
    if (!isCameraActive) {
      show({
        title: "Camera Not Active",
        description: "Please start the camera first",
        variant: 'destructive',
      });
      return;
    }

    setIsCapturing(true);
    try {
      const imageBlob = await cameraService.captureImage('blob') as Blob;
      const imageUrl = URL.createObjectURL(imageBlob);
      
      setCapturedImage(imageUrl);
      setCapturedImageBlob(imageBlob);
      
      show({
        title: "Image Captured",
        description: "Truck image captured successfully. Review and confirm to save.",
        variant: 'success',
      });
    } catch (error: any) {
      console.error('Failed to capture image:', error);
      show({
        title: "Capture Failed",
        description: error.message || "Failed to capture image",
        variant: 'destructive',
      });
    } finally {
      setIsCapturing(false);
    }
  };

  const retakeImage = () => {
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
    }
    setCapturedImage(null);
    setCapturedImageBlob(null);
  };

  const handleConfirmImage = async () => {
    if (!capturedImageBlob || !sessionId) {
      show({
        title: "Missing Data",
        description: "No image captured or session ID missing",
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    try {
      // Create File object from blob
      const fileName = `truck_image_${sessionId}_${Date.now()}.jpg`;
      const imageFile = cameraService.blobToFile(capturedImageBlob, fileName);

      // Call parent callback if provided
      if (onImageCaptured) {
        onImageCaptured(imageFile);
      }

      show({
        title: "Image Saved",
        description: "Truck image has been saved with the session data.",
        variant: 'success',
      });

      // Clean up and close
      await cleanupCamera();
      onComplete();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Failed to save image:', error);
      show({
        title: "Save Failed",
        description: error.message || "Failed to save truck image",
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (capturedImage || isCameraActive) {
      setShowConfirmClose(true);
    } else {
      onOpenChange(false);
    }
  };

  const handleConfirmClose = async () => {
    await cleanupCamera();
    setShowConfirmClose(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={() => handleClose()}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Capture Truck Image
              {vehicleNumber && (
                <span className="text-sm text-muted-foreground">- {vehicleNumber}</span>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Camera Selection */}
            {availableCameras.length > 1 && (
              <div className="flex items-center gap-4">
                <Label>Select Camera:</Label>
                <Select value={selectedCameraId} onValueChange={handleCameraChange}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Choose camera" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCameras.map((camera) => (
                      <SelectItem key={camera.deviceId} value={camera.deviceId}>
                        {camera.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Camera Preview */}
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium">Camera Preview</h3>
                      <div className="flex gap-2">
                        {!isCameraActive ? (
                          <Button
                            size="sm"
                            onClick={() => startCamera(selectedCameraId)}
                            disabled={isStartingCamera}
                          >
                            {isStartingCamera ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            ) : (
                              <Camera className="h-4 w-4 mr-2" />
                            )}
                            {isStartingCamera ? 'Starting...' : 'Start Camera'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={stopCamera}
                          >
                            <CameraOff className="h-4 w-4 mr-2" />
                            Stop Camera
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Video Preview */}
                    <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        style={{ transform: 'scaleX(-1)' }} // Mirror for better UX
                      />
                      {!isCameraActive && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center text-muted-foreground">
                            <Camera className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>Camera not active</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Capture Button */}
                    <Button
                      onClick={captureImage}
                      disabled={!isCameraActive || isCapturing}
                      className="w-full"
                      size="lg"
                    >
                      {isCapturing ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                      ) : (
                        <Camera className="h-4 w-4 mr-2" />
                      )}
                      {isCapturing ? 'Capturing...' : 'Capture Truck Image'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Captured Image Preview */}
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Captured Image</h3>

                    <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                      {capturedImage ? (
                        <img
                          ref={capturedImageRef}
                          src={capturedImage}
                          alt="Captured truck"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center text-muted-foreground">
                            <Upload className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>No image captured yet</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Image Actions */}
                    {capturedImage && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={retakeImage}
                          disabled={isUploading}
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Retake
                        </Button>
                        <Button
                          onClick={handleConfirmImage}
                          disabled={isUploading}
                          className="flex-1"
                        >
                          {isUploading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                          ) : (
                            <Check className="h-4 w-4 mr-2" />
                          )}
                          {isUploading ? 'Saving...' : 'Confirm & Save'}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">Instructions:</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Position the truck clearly in the camera frame</li>
                    <li>Ensure good lighting and the vehicle number plate is visible</li>
                    <li>Take multiple photos if needed by retaking</li>
                    <li>Review the captured image before confirming</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between pt-4 border-t">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              {!capturedImage && (
                <Button variant="outline" onClick={onComplete}>
                  Skip Image Capture
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Close Dialog */}
      <AlertDialog open={showConfirmClose} onOpenChange={setShowConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Truck Image Capture?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close? Any captured image will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmClose} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Close & Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}