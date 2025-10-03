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

export interface CapturedImage {
  file: File;
  cameraId: string;
  cameraLabel: string;
  imageUrl: string;
  timestamp: number;
}

interface TruckImageCaptureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  sessionId?: string;
  vehicleNumber?: string;
  onImageCaptured?: (imageFile: File) => void;
  onMultipleImagesCaptured?: (images: CapturedImage[]) => void;
  requiredImageCount?: number; // Number of images required (default 3)
}

export function TruckImageCaptureModal({
  open,
  onOpenChange,
  onComplete,
  sessionId,
  vehicleNumber,
  onImageCaptured,
  onMultipleImagesCaptured,
  requiredImageCount = 3,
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
  const [capturedImages, setCapturedImages] = useState<CapturedImage[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);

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
    setCapturedImages([]);
    setCurrentCameraIndex(0);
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

      // Get current camera info
      const currentCamera = availableCameras.find(cam => cam.deviceId === selectedCameraId);
      const cameraLabel = currentCamera?.label || `Camera ${currentCameraIndex + 1}`;

      // Create filename with camera info
      const fileName = `truck_image_${sessionId}_camera${currentCameraIndex + 1}_${Date.now()}.jpg`;
      const imageFile = cameraService.blobToFile(imageBlob, fileName);

      // Add to captured images list
      const newCapturedImage: CapturedImage = {
        file: imageFile,
        cameraId: selectedCameraId,
        cameraLabel: cameraLabel,
        imageUrl: imageUrl,
        timestamp: Date.now(),
      };

      setCapturedImage(imageUrl);
      setCapturedImageBlob(imageBlob);

      // Simply add the new image without checking for duplicates from same camera
      // This allows multiple images from the same camera
      setCapturedImages([...capturedImages, newCapturedImage]);

      const newTotalImages = capturedImages.length + 1;

      show({
        title: "Image Captured",
        description: `Image ${newTotalImages} captured from ${cameraLabel}`,
        variant: 'success',
      });

      // No auto-switching - let user manually choose which camera to use
      // Complete freedom in camera selection and image count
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

  const removeImage = (index: number) => {
    const imageToRemove = capturedImages[index];
    URL.revokeObjectURL(imageToRemove.imageUrl);
    setCapturedImages(capturedImages.filter((_, i) => i !== index));
  };

  const handleConfirmImages = async () => {
    if (capturedImages.length === 0) {
      show({
        title: "No Images",
        description: "Please capture at least one truck image",
        variant: 'destructive',
      });
      return;
    }

    // No restrictions on image count - user can capture any number they want

    setIsUploading(true);
    try {
      // Debug logging
      console.log('TruckImageCaptureModal: About to send', capturedImages.length, 'images');
      console.log('TruckImageCaptureModal: onMultipleImagesCaptured exists:', !!onMultipleImagesCaptured);
      console.log('TruckImageCaptureModal: onImageCaptured exists:', !!onImageCaptured);
      console.log('TruckImageCaptureModal: Images data:', capturedImages.map(img => ({
        cameraId: img.cameraId,
        cameraLabel: img.cameraLabel,
        fileName: img.file.name,
        fileSize: img.file.size
      })));

      // Call appropriate callback based on what's provided
      if (onMultipleImagesCaptured) {
        console.log('TruckImageCaptureModal: Using onMultipleImagesCaptured callback');
        onMultipleImagesCaptured(capturedImages);
      } else if (onImageCaptured && capturedImages.length > 0) {
        // Fallback to single image callback with first image
        console.log('TruckImageCaptureModal: Using onImageCaptured callback (fallback)');
        onImageCaptured(capturedImages[0].file);
      }

      show({
        title: "Images Saved",
        description: `${capturedImages.length} truck image(s) have been saved with camera information.`,
        variant: 'success',
      });

      // Clean up and close
      await cleanupCamera();
      onComplete();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Failed to save images:', error);
      show({
        title: "Save Failed",
        description: error.message || "Failed to save truck images",
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmImage = handleConfirmImages; // Keep for backward compatibility

  const handleClose = () => {
    if (capturedImages.length > 0 || capturedImage || isCameraActive) {
      setShowConfirmClose(true);
    } else {
      onOpenChange(false);
    }
  };

  const handleConfirmClose = async () => {
    await cleanupCamera();
    setShowConfirmClose(false);
    // Just close this modal - parent will handle closing all modals
    onOpenChange(false);
  };

  const handleOutsideClick = () => {
    // Always show confirmation dialog when clicking outside
    setShowConfirmClose(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOutsideClick}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Capture Truck Images ({capturedImages.length})
              {vehicleNumber && (
                <span className="text-sm text-muted-foreground">- {vehicleNumber}</span>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Progress Indicator */}
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-900">Images Captured</span>
                <span className="text-sm text-blue-700">{capturedImages.length} image{capturedImages.length !== 1 ? 's' : ''} captured</span>
              </div>
            </div>

            {/* Camera Selection */}
            {availableCameras.length > 0 && (
              <div className="flex items-center gap-4">
                <Label>Select Camera:</Label>
                <Select value={selectedCameraId} onValueChange={handleCameraChange}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Choose camera" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCameras.map((camera, index) => (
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

              {/* Captured Images Preview */}
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Captured Images</h3>

                    {/* Current Preview */}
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

                    {/* Thumbnails of all captured images */}
                    {capturedImages.length > 0 && (
                      <div className="space-y-2">
                        <Label>All Captured Images ({capturedImages.length}):</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {capturedImages.map((img, index) => {
                            // Count images from the same camera for numbering
                            const cameraImages = capturedImages.filter((i, idx) => idx <= index && i.cameraId === img.cameraId);
                            const cameraImageNumber = cameraImages.length;

                            return (
                              <div key={index} className="relative group">
                                <img
                                  src={img.imageUrl}
                                  alt={`Truck from ${img.cameraLabel} #${cameraImageNumber}`}
                                  className="w-full aspect-video object-cover rounded border"
                                />
                                <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1 rounded">
                                  {img.cameraLabel} #{cameraImageNumber}
                                </div>
                                <div className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-1 rounded">
                                  #{index + 1}
                                </div>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => removeImage(index)}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Image Actions */}
                    {capturedImage && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={retakeImage}
                          disabled={isUploading}
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Retake Current
                        </Button>
                      </div>
                    )}

                    {/* Confirm All Images Button */}
                    {capturedImages.length > 0 && (
                      <Button
                        onClick={handleConfirmImages}
                        disabled={isUploading}
                        className="w-full"
                      >
                        {isUploading ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                        ) : (
                          <Check className="h-4 w-4 mr-2" />
                        )}
                        {isUploading ? 'Saving...' : `Confirm & Save ${capturedImages.length} Image${capturedImages.length > 1 ? 's' : ''}`}
                      </Button>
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
                    <li>Capture any number of images using any combination of cameras</li>
                    <li>Complete freedom - take as many images as needed from any camera</li>
                    <li>Position the truck clearly in each camera frame</li>
                    <li>Ensure good lighting and the vehicle number plate is visible</li>
                    <li>Switch cameras to capture different angles of the truck</li>
                    <li>Review all captured images before confirming</li>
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
              Are you sure you want to close? You have captured {capturedImages.length} image(s) that will be lost.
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