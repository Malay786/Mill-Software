import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Camera,
  Video,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Wifi,
  WifiOff,
  Play,
  Pause,
  Maximize,
  Image as ImageIcon,
  Server,
  Settings,
  Info,
  FileVideo
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast-redux';
import Hls from 'hls.js';

interface CapturedImage {
  id: string;
  dataUrl: string;
  timestamp: number;
  fileName: string;
}

interface CameraConfig {
  rtspUrl: string;
  hlsServerUrl: string;
  httpPort: number;
  cameraName: string;
}

export default function CameraTest() {
  const { show } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Camera configuration
  const [config, setConfig] = useState<CameraConfig>({
    rtspUrl: 'rtsp://admin:admin%40123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=0',
    hlsServerUrl: 'http://localhost:8888/stream.m3u8',
    httpPort: 8888,
    cameraName: 'Truck Camera 1'
  });

  // State
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [serverStatus, setServerStatus] = useState<'unknown' | 'running' | 'stopped'>('unknown');
  const [capturedImages, setCapturedImages] = useState<CapturedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [streamStats, setStreamStats] = useState({
    bitrate: 0,
    fps: 0,
    resolution: '',
    buffered: 0
  });

  // Check if HLS server is running
  const checkServerStatus = async () => {
    try {
      const response = await fetch(config.hlsServerUrl, {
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

  // Initialize HLS player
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

        hls.loadSource(config.hlsServerUrl);
        hls.attachMedia(videoRef.current);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          console.log('HLS manifest parsed');
          setIsConnected(true);
          videoRef.current?.play().then(() => {
            setIsPlaying(true);
            show({
              title: 'Camera Connected',
              description: `Successfully connected to ${config.cameraName}`,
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

        // Monitor stream statistics
        hls.on(Hls.Events.FRAG_LOADED, (event, data) => {
          const stats = hls.bandwidthEstimate;
          setStreamStats(prev => ({
            ...prev,
            bitrate: Math.round(stats / 1000) // Convert to Kbps
          }));
        });

      } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        videoRef.current.src = config.hlsServerUrl;
        videoRef.current.addEventListener('loadedmetadata', () => {
          setIsConnected(true);
          videoRef.current?.play().then(() => {
            setIsPlaying(true);
            show({
              title: 'Camera Connected',
              description: `Successfully connected to ${config.cameraName}`,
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

  // Disconnect from camera
  const disconnect = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.src = '';
    }
    setIsConnected(false);
    setIsPlaying(false);
    setError(null);
    show({
      title: 'Disconnected',
      description: 'Camera stream disconnected',
      variant: 'default'
    });
  };

  // Toggle play/pause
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

  // Capture image from video stream
  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // Set canvas dimensions to video dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to data URL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const timestamp = Date.now();
    const fileName = `truck_${config.cameraName.replace(/\s+/g, '_')}_${timestamp}.jpg`;

    const newImage: CapturedImage = {
      id: `img_${timestamp}`,
      dataUrl,
      timestamp,
      fileName
    };

    setCapturedImages(prev => [newImage, ...prev]);

    show({
      title: 'Image Captured',
      description: `Image saved as ${fileName}`,
      variant: 'success'
    });
  };

  // Download image
  const downloadImage = (image: CapturedImage) => {
    const link = document.createElement('a');
    link.href = image.dataUrl;
    link.download = image.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    show({
      title: 'Download Started',
      description: `Downloading ${image.fileName}`,
      variant: 'success'
    });
  };

  // Delete image
  const deleteImage = (imageId: string) => {
    setCapturedImages(prev => prev.filter(img => img.id !== imageId));
  };

  // Update video metadata
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateMetadata = () => {
      setStreamStats(prev => ({
        ...prev,
        resolution: `${video.videoWidth}x${video.videoHeight}`,
        buffered: video.buffered.length > 0 ? video.buffered.end(0) : 0
      }));
    };

    video.addEventListener('loadedmetadata', updateMetadata);
    const interval = setInterval(updateMetadata, 1000);

    return () => {
      video.removeEventListener('loadedmetadata', updateMetadata);
      clearInterval(interval);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
    };
  }, []);

  // Check server status periodically
  useEffect(() => {
    checkServerStatus();
    const interval = setInterval(checkServerStatus, 5000);
    return () => clearInterval(interval);
  }, [config.hlsServerUrl]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Camera className="h-8 w-8" />
          Camera Integration Test
        </h1>
        <p className="text-gray-600">
          Test RTSP camera connection via HLS streaming server for LAN network cameras
        </p>
      </div>

      {/* Server Status Alert */}
      <Alert variant={serverStatus === 'running' ? 'default' : 'destructive'}>
        {serverStatus === 'running' ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : (
          <AlertCircle className="h-4 w-4" />
        )}
        <AlertTitle className="flex items-center gap-2">
          HLS Server Status: {' '}
          <Badge variant={serverStatus === 'running' ? 'default' : 'destructive'}>
            {serverStatus === 'running' ? 'Running' : 'Stopped'}
          </Badge>
        </AlertTitle>
        <AlertDescription>
          {serverStatus === 'running' ? (
            'Python camera server is running and ready to stream'
          ) : (
            <>
              The Python camera server is not running. Start it with: <code className="bg-gray-100 px-2 py-1 rounded">python cameraServer.py</code>
            </>
          )}
        </AlertDescription>
      </Alert>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Camera Configuration
              </CardTitle>
              <CardDescription>Configure your RTSP camera settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cameraName">Camera Name</Label>
                <Input
                  id="cameraName"
                  value={config.cameraName}
                  onChange={(e) => setConfig({ ...config, cameraName: e.target.value })}
                  disabled={isConnected}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rtspUrl">RTSP URL</Label>
                <Input
                  id="rtspUrl"
                  value={config.rtspUrl}
                  onChange={(e) => setConfig({ ...config, rtspUrl: e.target.value })}
                  disabled={isConnected}
                  placeholder="rtsp://user:pass@ip:port/path"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hlsUrl">HLS Server URL</Label>
                <Input
                  id="hlsUrl"
                  value={config.hlsServerUrl}
                  onChange={(e) => setConfig({ ...config, hlsServerUrl: e.target.value })}
                  disabled={isConnected}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="httpPort">HTTP Port</Label>
                <Input
                  id="httpPort"
                  type="number"
                  value={config.httpPort}
                  onChange={(e) => setConfig({ ...config, httpPort: parseInt(e.target.value) })}
                  disabled={isConnected}
                />
              </div>

              <div className="flex gap-2">
                {!isConnected ? (
                  <Button
                    onClick={initializeHLS}
                    disabled={isConnecting || serverStatus !== 'running'}
                    className="flex-1"
                  >
                    {isConnecting ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Wifi className="h-4 w-4 mr-2" />
                        Connect
                      </>
                    )}
                  </Button>
                ) : (
                  <Button onClick={disconnect} variant="destructive" className="flex-1">
                    <WifiOff className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                )}
                <Button
                  onClick={checkServerStatus}
                  variant="outline"
                  size="icon"
                  title="Refresh server status"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Stream Statistics */}
          {isConnected && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Info className="h-4 w-4" />
                  Stream Statistics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <Badge variant={isPlaying ? 'default' : 'secondary'}>
                    {isPlaying ? 'Playing' : 'Paused'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Resolution:</span>
                  <span className="font-mono">{streamStats.resolution || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bitrate:</span>
                  <span className="font-mono">{streamStats.bitrate} Kbps</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Buffered:</span>
                  <span className="font-mono">{streamStats.buffered.toFixed(2)}s</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Video Preview */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Video className="h-5 w-5" />
                  Live Camera Feed
                </div>
                <Badge variant={isConnected ? 'default' : 'secondary'}>
                  {isConnected ? 'Connected' : 'Disconnected'}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Video Player */}
                <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-contain"
                    controls={false}
                    playsInline
                    muted
                  />
                  {!isConnected && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center text-white">
                        <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">No Camera Feed</p>
                        <p className="text-sm text-gray-400">Connect to start streaming</p>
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
                    disabled={!isConnected || !isPlaying}
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Capture Image
                  </Button>
                  <Button
                    onClick={() => videoRef.current?.requestFullscreen()}
                    disabled={!isConnected}
                    variant="outline"
                  >
                    <Maximize className="h-4 w-4 mr-2" />
                    Fullscreen
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Captured Images */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Captured Images ({capturedImages.length})
              </CardTitle>
              <CardDescription>
                Images captured from the live camera feed
              </CardDescription>
            </CardHeader>
            <CardContent>
              {capturedImages.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No images captured yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {capturedImages.map((image) => (
                    <div key={image.id} className="relative group">
                      <img
                        src={image.dataUrl}
                        alt={image.fileName}
                        className="w-full aspect-video object-cover rounded-lg border"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-xs truncate">{image.fileName}</p>
                        <p className="text-xs text-gray-300">
                          {new Date(image.timestamp).toLocaleTimeString()}
                        </p>
                        <div className="flex gap-1 mt-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => downloadImage(image)}
                            className="flex-1 h-7 text-xs"
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Download
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteImage(image.id)}
                            className="h-7 px-2"
                          >
                            ×
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Setup Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            Setup Instructions
          </CardTitle>
          <CardDescription>How to configure and use the camera integration</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="setup">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="setup">Setup</TabsTrigger>
              <TabsTrigger value="python">Python Server</TabsTrigger>
              <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
            </TabsList>

            <TabsContent value="setup" className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium">Prerequisites</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Python 3.7 or higher installed</li>
                  <li>FFmpeg installed on your system</li>
                  <li>RTSP camera accessible on your LAN network</li>
                  <li>Camera credentials (username/password)</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Installation Steps</h4>
                <ol className="text-sm text-gray-600 space-y-2 list-decimal list-inside">
                  <li>
                    <strong>Install FFmpeg:</strong>
                    <div className="ml-6 mt-1 p-2 bg-gray-100 rounded font-mono text-xs">
                      # Ubuntu/Debian<br />
                      sudo apt-get install ffmpeg<br />
                      <br />
                      # macOS<br />
                      brew install ffmpeg<br />
                      <br />
                      # Windows<br />
                      Download from https://ffmpeg.org/download.html
                    </div>
                  </li>
                  <li>
                    <strong>Configure Camera Settings:</strong>
                    <div className="ml-6 mt-1 text-xs">
                      Update the RTSP_URL in <code>cameraServer.py</code> with your camera details
                    </div>
                  </li>
                  <li>
                    <strong>Start the Python Server:</strong>
                    <div className="ml-6 mt-1 p-2 bg-gray-100 rounded font-mono text-xs">
                      python cameraServer.py
                    </div>
                  </li>
                  <li>
                    <strong>Connect in Browser:</strong>
                    <div className="ml-6 mt-1 text-xs">
                      Use the "Connect" button above to start streaming
                    </div>
                  </li>
                </ol>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">RTSP URL Format</h4>
                <div className="p-2 bg-gray-100 rounded font-mono text-xs">
                  rtsp://username:password@ip_address:port/path
                </div>
                <p className="text-sm text-gray-600">
                  Example: <code className="bg-gray-100 px-1 rounded">rtsp://admin:admin123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=0</code>
                </p>
              </div>
            </TabsContent>

            <TabsContent value="python" className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium">Python Camera Server</h4>
                <p className="text-sm text-gray-600">
                  The Python server converts RTSP streams to HLS format for browser compatibility.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Server Configuration</h4>
                <div className="p-3 bg-gray-100 rounded font-mono text-xs space-y-1">
                  <div><span className="text-blue-600">RTSP_URL</span> = 'your_camera_rtsp_url'</div>
                  <div><span className="text-blue-600">OUTPUT_DIR</span> = './hls_stream'</div>
                  <div><span className="text-blue-600">HTTP_PORT</span> = 8080</div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Server Commands</h4>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-medium">Start Server:</p>
                    <div className="p-2 bg-gray-100 rounded font-mono text-xs">
                      python cameraServer.py
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Stop Server:</p>
                    <div className="p-2 bg-gray-100 rounded font-mono text-xs">
                      Press Ctrl+C in the terminal
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Server Features</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Automatic RTSP to HLS conversion using FFmpeg</li>
                  <li>CORS-enabled HTTP server for browser access</li>
                  <li>Low-latency streaming with adaptive segments</li>
                  <li>Automatic cleanup of old segments</li>
                  <li>Graceful shutdown handling</li>
                </ul>
              </div>
            </TabsContent>

            <TabsContent value="troubleshooting" className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Server Not Running</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Verify Python is installed: <code>python --version</code></li>
                  <li>Check if port 8080 is already in use</li>
                  <li>Ensure cameraServer.py is in the project root</li>
                  <li>Check for Python errors in the terminal</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-red-600">FFmpeg Not Found</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Verify FFmpeg is installed: <code>ffmpeg -version</code></li>
                  <li>Add FFmpeg to system PATH</li>
                  <li>Restart terminal after installation</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Cannot Connect to Camera</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Verify camera IP address is correct</li>
                  <li>Check camera credentials (username/password)</li>
                  <li>Ensure camera is on the same network</li>
                  <li>Verify RTSP port (usually 554)</li>
                  <li>Test RTSP URL with VLC Media Player first</li>
                  <li>Check firewall settings</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Video Not Playing</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Check browser console for errors</li>
                  <li>Verify HLS server URL is correct</li>
                  <li>Ensure stream.m3u8 file is being created</li>
                  <li>Check network tab in browser DevTools</li>
                  <li>Try refreshing the page</li>
                  <li>Clear browser cache</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-red-600">High Latency</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>Reduce HLS segment size in cameraServer.py</li>
                  <li>Use TCP transport for RTSP (already configured)</li>
                  <li>Check network bandwidth</li>
                  <li>Reduce video resolution if needed</li>
                </ul>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
