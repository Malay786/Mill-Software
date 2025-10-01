# Camera Integration Guide

This guide explains how to integrate RTSP cameras from your LAN network with the browser-based Mill Software application.

## Overview

Since browsers cannot directly access RTSP camera streams, we use a Python-based intermediary server that converts RTSP streams to HLS (HTTP Live Streaming) format, which browsers can consume.

## Architecture

```
RTSP Camera → Python Server (FFmpeg) → HLS Stream → Browser (HLS.js)
```

1. **RTSP Camera**: Your IP camera on the LAN network
2. **Python Server**: Runs FFmpeg to convert RTSP to HLS
3. **HLS Stream**: Browser-compatible HTTP streaming format
4. **Browser**: React app consumes HLS stream using HLS.js library

## Prerequisites

### Software Requirements

- Python 3.7 or higher
- FFmpeg (video processing tool)
- Node.js and npm (for the React app)
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Hardware Requirements

- RTSP-compatible IP camera on your LAN
- Camera credentials (username and password)
- Network connectivity between server and camera

## Installation

### 1. Install FFmpeg

#### Windows
Download from [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html)
1. Download the Windows build
2. Extract to `C:\ffmpeg`
3. Add `C:\ffmpeg\bin` to your PATH environment variable

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

#### macOS
```bash
brew install ffmpeg
```

Verify installation:
```bash
ffmpeg -version
```

### 2. Install Node.js Dependencies

The HLS.js library has already been installed in your project:
```bash
npm install hls.js @types/hls.js
```

## Configuration

### 1. Configure Camera Server

Edit `cameraServer.py` in the project root:

```python
# Configuration
RTSP_URL = 'rtsp://username:password@ip_address:port/path'
OUTPUT_DIR = './hls_stream'
HTTP_PORT = 8080
```

#### RTSP URL Format

```
rtsp://[username]:[password]@[ip_address]:[port]/[path]
```

**Examples:**
- `rtsp://admin:admin123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=0`
- `rtsp://root:pass@192.168.1.100:554/stream1`
- `rtsp://user:p%40ss@10.0.0.50:554/live/main`

**Notes:**
- URL-encode special characters (e.g., `@` becomes `%40`)
- Default RTSP port is usually 554
- Path varies by camera manufacturer

### 2. Find Your Camera's RTSP URL

Check your camera's documentation or try these common formats:

**Hikvision:**
```
rtsp://username:password@ip:554/Streaming/Channels/101
```

**Dahua:**
```
rtsp://username:password@ip:554/cam/realmonitor?channel=1&subtype=0
```

**Axis:**
```
rtsp://username:password@ip:554/axis-media/media.amp
```

**Generic:**
```
rtsp://username:password@ip:554/stream1
rtsp://username:password@ip:554/live
rtsp://username:password@ip:554/video
```

### 3. Test RTSP Connection

Before using the web interface, test your RTSP URL with VLC Media Player:

1. Open VLC
2. Media → Open Network Stream
3. Enter your RTSP URL
4. Click Play

If the stream works in VLC, it will work with our system.

## Usage

### 1. Start the Python Camera Server

Open a terminal in the project root directory:

```bash
python cameraServer.py
```

You should see:
```
============================================================
RTSP to HLS Converter Daemon
============================================================
Starting FFmpeg conversion...
RTSP URL: rtsp://admin:***@192.168.0.56:554/...
Output directory: ./hls_stream
FFmpeg process started successfully
HTTP server started on http://localhost:8080
Stream URL: http://localhost:8080/stream.m3u8

✓ Daemon is running
✓ Access stream at: http://localhost:8080/stream.m3u8

Press Ctrl+C to stop
```

### 2. Access Camera Test Page

1. Start your React development server:
```bash
npm run dev
```

2. Login to the application
3. Navigate to **Testing & Diagnostics → Camera Test** (Admin only)
4. Click the **Connect** button
5. Wait for the live feed to appear

### 3. Capture Images

Once connected:
1. Click **Capture Image** to take a snapshot
2. Captured images appear in the gallery below
3. Click **Download** on any image to save it locally
4. Use **Fullscreen** for better viewing

## Camera Server Details

### Server Configuration

The Python server (`cameraServer.py`) provides:

- **RTSP to HLS Conversion**: Uses FFmpeg to convert RTSP stream to browser-compatible HLS
- **HTTP Server**: Serves HLS files with CORS enabled
- **Low Latency**: 2-second segments for near real-time streaming
- **Auto Cleanup**: Automatically removes old segments
- **Graceful Shutdown**: Proper cleanup on Ctrl+C

### FFmpeg Parameters

```bash
ffmpeg \
  -rtsp_transport tcp \           # TCP for reliable connection
  -i rtsp://camera_url \          # Input RTSP stream
  -c:v copy \                     # Copy video (no re-encoding)
  -c:a aac \                      # Convert audio to AAC
  -f hls \                        # Output format: HLS
  -hls_time 2 \                   # 2-second segments
  -hls_list_size 5 \              # Keep last 5 segments
  -hls_flags delete_segments+append_list \
  output.m3u8
```

### Server Commands

**Start Server:**
```bash
python cameraServer.py
```

**Stop Server:**
Press `Ctrl+C` in the terminal

**Change Port:**
Edit `HTTP_PORT` in `cameraServer.py`

## Troubleshooting

### Camera Server Issues

#### "FFmpeg not found"
- Verify FFmpeg is installed: `ffmpeg -version`
- Check PATH environment variable includes FFmpeg
- Restart terminal after installation

#### "Server not running" in browser
- Check if Python server is running
- Verify no other application is using port 8080
- Check firewall settings
- Try: `netstat -an | findstr 8080` (Windows) or `lsof -i :8080` (Unix)

#### "Cannot connect to RTSP camera"
- Verify camera IP address
- Test RTSP URL in VLC first
- Check camera credentials
- Ensure camera is on same network
- Check firewall/router settings
- Try ping: `ping 192.168.0.56`

### Browser Issues

#### "HLS is not supported"
- Use modern browser (Chrome, Firefox, Edge, Safari)
- Update browser to latest version
- Check browser console for errors

#### "Video not playing"
- Verify HLS server is running
- Check browser console for errors
- Verify `stream.m3u8` file is being created
- Clear browser cache
- Try incognito/private mode

#### "High latency or buffering"
- Reduce HLS segment time in `cameraServer.py`
- Check network bandwidth
- Reduce camera resolution/bitrate
- Close other network-intensive applications

### Network Issues

#### "Cannot access camera from server"
- Verify server and camera are on same network
- Check IP address is correct
- Test with ping: `ping camera_ip`
- Disable VPN if active
- Check firewall rules

#### "Browser cannot access HLS server"
- Verify server is running on correct port
- Check CORS settings
- Try accessing directly: `http://localhost:8080/stream.m3u8`
- Disable browser extensions that might block requests

## Multiple Camera Support

To use multiple cameras simultaneously:

### Option 1: Multiple Server Instances

Run separate Python servers on different ports:

```python
# Camera 1 - Port 8080
python cameraServer.py  # Configure for Camera 1

# Camera 2 - Port 8081
# Modify cameraServer.py to use different port and output directory
python cameraServer2.py  # Configure for Camera 2
```

### Option 2: Modify Configuration

Update the Camera Test page to switch between cameras by changing the configuration.

## Performance Optimization

### Reduce Latency
- Decrease segment time: `-hls_time 1` (1 second)
- Reduce buffer settings in HLS.js config
- Use TCP transport for RTSP

### Save Bandwidth
- Lower camera resolution
- Reduce frame rate
- Adjust video quality settings on camera

### Improve Stability
- Use wired network connection
- Ensure adequate server resources
- Monitor FFmpeg process health

## Security Considerations

1. **Camera Credentials**: Store securely, don't commit to version control
2. **Network Security**: Use camera on isolated VLAN if possible
3. **HTTPS**: Consider using HTTPS for production
4. **Access Control**: Restrict camera test page to admin users only (already implemented)
5. **Firewall**: Allow only necessary ports

## Integration with Truck Image Capture

The camera test page serves as a testing ground. To integrate with the Truck Image Capture Modal:

1. Ensure camera server is running
2. Update `TruckImageCaptureModal.tsx` to use HLS stream
3. Configure camera URLs in settings
4. Test thoroughly before production use

## Technical Details

### HLS.js Configuration

The browser player uses these settings for optimal performance:

```javascript
{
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
  liveDurationInfinity: true
}
```

### Stream Statistics

The Camera Test page monitors:
- Connection status
- Video resolution
- Bitrate
- Buffer level
- Playback state

## Support

### Logs

Check these logs for debugging:

1. **Python Server**: Terminal output where `cameraServer.py` is running
2. **FFmpeg**: Errors displayed in server terminal
3. **Browser**: Developer Console (F12)
4. **Network**: Browser DevTools → Network tab

### Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| "Camera Not Supported" | Browser doesn't support MediaDevices API | Use modern browser |
| "Server Not Running" | Python server not started | Start `cameraServer.py` |
| "Cannot connect to camera" | RTSP URL wrong or camera offline | Verify URL and camera status |
| "Fatal error" | FFmpeg crashed | Check server logs, restart server |

## Additional Resources

- [FFmpeg Documentation](https://ffmpeg.org/documentation.html)
- [HLS.js GitHub](https://github.com/video-dev/hls.js/)
- [RTSP Specification](https://tools.ietf.org/html/rfc2326)
- [HLS Specification](https://tools.ietf.org/html/rfc8216)

## License

This camera integration is part of the Mill Software Frontend application.
