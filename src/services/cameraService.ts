// Camera Service for capturing truck images
// Uses MediaDevices API to access camera and capture images

interface CameraConfig {
  width?: number;
  height?: number;
  facingMode?: 'user' | 'environment';
  aspectRatio?: number;
}

interface CameraDevice {
  deviceId: string;
  label: string;
  kind: string;
}

class CameraService {
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private isActive = false;

  // Default configuration
  private config: CameraConfig = {
    width: 1920,
    height: 1080,
    facingMode: 'environment', // Use rear camera by default for truck photos
    aspectRatio: 16/9
  };

  constructor(customConfig?: CameraConfig) {
    if (customConfig) {
      this.config = { ...this.config, ...customConfig };
    }
  }

  // Check if camera API is supported
  isSupported(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  // Get list of available cameras
  async getAvailableCameras(): Promise<CameraDevice[]> {
    if (!this.isSupported()) {
      throw new Error('Camera API is not supported in this browser');
    }

    try {
      // Request permission first to get device labels
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      tempStream.getTracks().forEach(track => track.stop());

      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter(device => device.kind === 'videoinput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${device.deviceId.substring(0, 8)}`,
          kind: device.kind
        }));
    } catch (error) {
      console.error('Failed to get available cameras:', error);
      throw error;
    }
  }

  // Start camera stream
  async startCamera(
    videoElement: HTMLVideoElement,
    deviceId?: string
  ): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Camera API is not supported in this browser');
    }

    try {
      // Stop any existing stream
      await this.stopCamera();

      // Build constraints
      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: this.config.width },
          height: { ideal: this.config.height },
          aspectRatio: { ideal: this.config.aspectRatio },
          facingMode: this.config.facingMode,
          ...(deviceId && { deviceId: { exact: deviceId } })
        },
        audio: false
      };

      // Get camera stream
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Attach stream to video element
      this.videoElement = videoElement;
      this.videoElement.srcObject = this.stream;
      
      // Ensure video plays
      await this.videoElement.play();
      
      this.isActive = true;
    } catch (error) {
      console.error('Failed to start camera:', error);
      throw error;
    }
  }

  // Stop camera stream
  async stopCamera(): Promise<void> {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
      this.videoElement = null;
    }

    this.isActive = false;
  }

  // Capture image from video stream
  async captureImage(format: 'blob' | 'dataUrl' = 'blob'): Promise<Blob | string> {
    if (!this.videoElement || !this.isActive) {
      throw new Error('Camera is not active. Please start the camera first.');
    }

    try {
      // Create canvas if not exists
      if (!this.canvasElement) {
        this.canvasElement = document.createElement('canvas');
      }

      // Set canvas dimensions to video dimensions
      const videoWidth = this.videoElement.videoWidth;
      const videoHeight = this.videoElement.videoHeight;
      
      if (videoWidth === 0 || videoHeight === 0) {
        throw new Error('Video stream not ready');
      }

      this.canvasElement.width = videoWidth;
      this.canvasElement.height = videoHeight;

      // Draw video frame to canvas
      const context = this.canvasElement.getContext('2d');
      if (!context) {
        throw new Error('Failed to get canvas context');
      }

      context.drawImage(this.videoElement, 0, 0, videoWidth, videoHeight);

      // Return as requested format
      if (format === 'dataUrl') {
        return this.canvasElement.toDataURL('image/jpeg', 0.9);
      } else {
        return new Promise((resolve, reject) => {
          this.canvasElement!.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Failed to create blob from canvas'));
              }
            },
            'image/jpeg',
            0.9
          );
        });
      }
    } catch (error) {
      console.error('Failed to capture image:', error);
      throw error;
    }
  }

  // Capture multiple images
  async captureMultipleImages(
    count: number,
    delayMs: number = 1000,
    format: 'blob' | 'dataUrl' = 'blob'
  ): Promise<(Blob | string)[]> {
    const images: (Blob | string)[] = [];

    for (let i = 0; i < count; i++) {
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
      const image = await this.captureImage(format);
      images.push(image);
    }

    return images;
  }

  // Switch between cameras
  async switchCamera(deviceId: string): Promise<void> {
    if (!this.videoElement) {
      throw new Error('No video element set');
    }

    await this.startCamera(this.videoElement, deviceId);
  }

  // Toggle between front and rear camera
  async toggleCamera(): Promise<void> {
    if (!this.videoElement) {
      throw new Error('No video element set');
    }

    this.config.facingMode = this.config.facingMode === 'user' ? 'environment' : 'user';
    await this.startCamera(this.videoElement);
  }

  // Get current camera status
  getCameraStatus(): boolean {
    return this.isActive;
  }

  // Get current stream
  getCurrentStream(): MediaStream | null {
    return this.stream;
  }

  // Convert blob to File object
  blobToFile(blob: Blob, fileName: string): File {
    return new File([blob], fileName, { 
      type: blob.type || 'image/jpeg',
      lastModified: Date.now()
    });
  }

  // Resize image if needed
  async resizeImage(
    imageBlob: Blob,
    maxWidth: number,
    maxHeight: number
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      img.onload = () => {
        let { width, height } = img;

        // Calculate new dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw and resize
        ctx.drawImage(img, 0, 0, width, height);

        // Convert back to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to create resized blob'));
            }
          },
          'image/jpeg',
          0.9
        );
      };

      img.onerror = () => {
        reject(new Error('Failed to load image for resizing'));
      };

      // Load image from blob
      img.src = URL.createObjectURL(imageBlob);
    });
  }
}

// Export singleton instance
export const cameraService = new CameraService();

// Export types
export type { CameraConfig, CameraDevice };