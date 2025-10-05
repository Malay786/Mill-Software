import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Camera,
  RotateCcw,
  Check,
  X,
  Upload,
  AlertCircle,
  Truck,
  Wifi,
  WifiOff,
  RefreshCw,
  Play,
  Pause
} from "lucide-react";
import { useToast } from "@/hooks/use-toast-redux";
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
import Hls from 'hls.js';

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
  hlsServerUrl?: string; // HLS stream URL from camera server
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
  hlsServerUrl = 'http://localhost:8888/stream.m3u8',
}: TruckImageCaptureModalProps) {
  const { show } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Camera state
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [serverStatus, setServerStatus] = useState<'unknown' | 'running' | 'stopped'>('unknown');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedImages, setCapturedImages] = useState<CapturedImage[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if HLS server is running
  const checkServerStatus = async () => {
    try {
      const response = await fetch(hlsServerUrl, {
        method: 'HEAD',
        cache: 'no-cache'
      });
      if (response.ok) {
        setServerStatus('running');
        return true;
      }
      setServerStatus('stopped');
      return false;
    } catch (error) {
      setServerStatus('stopped');
      return false;
    }
  };

  // Initialize HLS stream when modal opens
  useEffect(() => {
    if (open) {
      initializeHLS();
    } else {
      cleanupHLS();
    }

    return () => {
      cleanupHLS();
    };
  }, [open]);

  // Check server status periodically
  useEffect(() => {
    if (open) {
      checkServerStatus();
      const interval = setInterval(checkServerStatus, 5000);
      return () => clearInterval(interval);
    }
  }, [open, hlsServerUrl]);

  const initializeHLS = async () => {
    if (!videoRef.current) return;

    setIsConnecting(true);
    setError(null);

    try {
      // Check if server is running
      const serverRunning = await checkServerStatus();
      if (!serverRunning) {
        throw new Error('HLS server is not running. Please start the Python camera server first.');
      }

      // Clean up existing HLS instance
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }

      if (Hls.isSupported()) {
        const hls = new Hls({
          debug: false,
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90,
          maxBufferLength: 30,
          maxMaxBufferLength: 600,
          maxBufferSize: 60 * 1000 * 1000,
          maxBufferHole: 0.5,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 10,
          liveDurationInfinity: true,
          highBufferWatchdogPeriod: 2
        });

        hlsRef.current = hls;

        hls.loadSource(hlsServerUrl);
        hls.attachMedia(videoRef.current);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          console.log('HLS manifest parsed');
          setIsConnected(true);
          videoRef.current?.play().then(() => {
            setIsPlaying(true);
            show({
              title: 'Camera Connected',
              description: `Successfully connected to truck camera`,
              variant: 'success'
            });
          });
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
          console.error('HLS Error:', data);
          if (data.fatal) {
            setIsConnected(false);
            setIsPlaying(false);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                setError('Network error - trying to recover');
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                setError('Media error - trying to recover');
                hls.recoverMediaError();
                break;
              default:
                setError(`Fatal error: ${data.details}`);
                hls.destroy();
                break;
            }
          }
        });

      } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        videoRef.current.src = hlsServerUrl;
        videoRef.current.addEventListener('loadedmetadata', () => {
          setIsConnected(true);
          videoRef.current?.play().then(() => {
            setIsPlaying(true);
            show({
              title: 'Camera Connected',
              description: `Successfully connected to truck camera`,
              variant: 'success'
            });
          });
        });
      } else {
        throw new Error('HLS is not supported in this browser');
      }

    } catch (err: any) {
      console.error('Failed to initialize HLS:', err);
      setError(err.message);
      show({
        title: 'Connection Failed',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const cleanupHLS = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.src = '';
    }
    setIsConnected(false);
    setIsPlaying(false);
    setCapturedImage(null);
    setCapturedImages([]);
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play().then(() => setIsPlaying(true));
      }
    }
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current || !isConnected) {
      show({
        title: "Camera Not Connected",
        description: "Please wait for camera to connect",
        variant: 'destructive',
      });
      return;
    }

    setIsCapturing(true);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Set canvas dimensions to video dimensions
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw video frame to canvas
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to get canvas context');
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to blob
      canvas.toBlob((blob) => {
        if (!blob) {
          throw new Error('Failed to create image blob');
        }

        const imageUrl = URL.createObjectURL(blob);
        const timestamp = Date.now();
        const fileName = `truck_image_${sessionId}_${timestamp}.jpg`;
        const imageFile = new File([blob], fileName, { type: 'image/jpeg' });

        const newCapturedImage: CapturedImage = {
          file: imageFile,
          cameraId: 'hls-camera',
          cameraLabel: vehicleNumber || 'Truck Camera',
          imageUrl: imageUrl,
          timestamp: timestamp,
        };

        setCapturedImage(imageUrl);
        setCapturedImages([...capturedImages, newCapturedImage]);

        show({
          title: "Image Captured",
          description: `Image ${capturedImages.length + 1} captured successfully`,
          variant: 'success',
        });

        setIsCapturing(false);
      }, 'image/jpeg', 0.9);

    } catch (error: any) {
      console.error('Failed to capture image:', error);
      show({
        title: "Capture Failed",
        description: error.message || "Failed to capture image",
        variant: 'destructive',
      });
      setIsCapturing(false);
    }
  };

  const retakeImage = () => {
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
    }
    setCapturedImage(null);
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
      cleanupHLS();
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
    if (capturedImages.length > 0 || capturedImage || isConnected) {
      setShowConfirmClose(true);
    } else {
      onOpenChange(false);
    }
  };

  const handleConfirmClose = () => {
    cleanupHLS();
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
              Capture Truck Images - LAN Camera ({capturedImages.length})
              {vehicleNumber && (
                <span className="text-sm text-muted-foreground">- {vehicleNumber}</span>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Server Status */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                {serverStatus === 'running' ? (
                  <Wifi className="h-4 w-4 text-green-600" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-600" />
                )}
                <span className="text-sm font-medium">Camera Server Status:</span>
                <Badge variant={serverStatus === 'running' ? 'default' : 'destructive'}>
                  {serverStatus === 'running' ? 'Running' : 'Stopped'}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={isConnected ? 'default' : 'secondary'}>
                  {isConnected ? 'Connected' : 'Disconnected'}
                </Badge>
                <Button
                  onClick={checkServerStatus}
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  title="Refresh server status"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                <AlertCircle className="h-4 w-4 inline mr-2" />
                {error}
              </div>
            )}

            {/* Progress Indicator */}
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-900">Images Captured</span>
                <span className="text-sm text-blue-700">{capturedImages.length} image{capturedImages.length !== 1 ? 's' : ''} captured</span>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Camera Preview */}
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium">Live Camera Feed</h3>
                      {isConnecting && (
                        <div className="text-sm text-gray-500">Connecting...</div>
                      )}
                    </div>

                    {/* Video Preview */}
                    <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-contain"
                      />
                      {!isConnected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                          <div className="text-center text-muted-foreground">
                            <Camera className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">
                              {isConnecting ? 'Connecting to camera...' : 'Camera not connected'}
                            </p>
                            {serverStatus === 'stopped' && (
                              <p className="text-xs mt-2 text-red-600">
                                Please start the camera server first
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                      {isConnecting && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <div className="text-center text-white">
                            <div className="h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent mx-auto mb-4" />
                            <p className="text-lg font-medium">Connecting to camera...</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Video Controls */}
                    <div className="flex gap-2">
                      <Button
                        onClick={togglePlayPause}
                        disabled={!isConnected}
                        variant="outline"
                        size="sm"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-4 w-4 mr-2" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-2" />
                            Play
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={captureImage}
                        disabled={!isConnected || !isPlaying || isCapturing}
                        className="flex-1"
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
                          {capturedImages.map((img, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={img.imageUrl}
                                alt={`Truck image ${index + 1}`}
                                className="w-full aspect-video object-cover rounded border"
                              />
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
                          ))}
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
                    <li>Ensure Python camera server is running (python cameraServer.py)</li>
                    <li>Wait for camera feed to connect and display</li>
                    <li>Capture clear images of the truck from different angles</li>
                    <li>Ensure good lighting and the vehicle number plate is visible</li>
                    <li>Review all captured images before confirming</li>
                    <li>Images are captured from your LAN camera via HLS stream</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between pt-4 border-t">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="outline" onClick={onComplete}>
                Skip Image Capture
              </Button>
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

      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </>
  );
}