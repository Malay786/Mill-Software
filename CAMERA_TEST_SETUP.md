# Camera Test Page - Quick Setup Guide

## What's Been Created

A complete camera testing page has been added to test RTSP camera integration from your LAN network through a browser-compatible HLS streaming server.

## Files Created/Modified

### New Files
1. **`src/pages/CameraTest.tsx`** - Main camera testing page with live feed, capture, and diagnostics
2. **`README_CAMERA_INTEGRATION.md`** - Comprehensive integration guide
3. **`start-camera-server.bat`** - Windows quick start script
4. **`start-camera-server.sh`** - Unix/Mac quick start script
5. **`CAMERA_TEST_SETUP.md`** - This file

### Modified Files
1. **`src/App.tsx`** - Added `/camera-test` route
2. **`src/components/Sidebar.tsx`** - Added "Camera Test" menu item under "Testing & Diagnostics" (Admin only)
3. **`package.json`** - Added npm scripts for camera server

### Existing File (Already in your project)
- **`cameraServer.py`** - Python server that converts RTSP to HLS

## Quick Start

### Step 1: Install FFmpeg

**Windows:**
1. Download from https://ffmpeg.org/download.html
2. Extract to `C:\ffmpeg`
3. Add `C:\ffmpeg\bin` to PATH

**Verify:**
```bash
ffmpeg -version
```

### Step 2: Configure Camera

Edit `cameraServer.py` (line 149):
```python
RTSP_URL = 'rtsp://username:password@camera_ip:554/path'
```

Example:
```python
RTSP_URL = 'rtsp://admin:admin@123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=0'
```

### Step 3: Start Camera Server

**Option A - Double-click:**
- Windows: Double-click `start-camera-server.bat`
- Unix/Mac: Run `./start-camera-server.sh` (make executable first: `chmod +x start-camera-server.sh`)

**Option B - Command line:**
```bash
npm run camera-server
```

**Option C - Start everything together:**
```bash
npm run dev:full  # Starts both React dev server and camera server
```

You should see:
```
============================================================
RTSP to HLS Converter Daemon
============================================================
Starting FFmpeg conversion...
✓ Daemon is running
✓ Access stream at: http://localhost:8080/stream.m3u8
```

### Step 4: Access Camera Test Page

1. Start React app (if not already running):
   ```bash
   npm run dev
   ```

2. Login to the application

3. Navigate to: **Testing & Diagnostics → Camera Test**
   - This menu item is visible only to Admin users

4. Click **Connect** button

5. View live camera feed and capture images

## Features

### Camera Test Page

✅ **Live Video Streaming**
- Real-time RTSP camera feed via HLS
- Low-latency streaming (2-second segments)
- Automatic reconnection on errors
- Play/Pause controls
- Fullscreen mode

✅ **Camera Configuration**
- Camera name/label
- RTSP URL configuration
- HLS server URL
- Port configuration
- Save and reload settings

✅ **Server Status Monitoring**
- Real-time server status indicator
- Auto-refresh every 5 seconds
- Connection status badges

✅ **Image Capture**
- Capture snapshots from live feed
- Preview captured images
- Download images locally
- Delete unwanted captures
- Automatic timestamping
- Filename with camera label

✅ **Stream Statistics**
- Video resolution
- Bitrate monitoring
- Buffer status
- Connection state

✅ **Comprehensive Documentation**
- Setup instructions tab
- Python server details
- Troubleshooting guide
- RTSP URL examples

## Testing Checklist

- [ ] FFmpeg installed and in PATH
- [ ] RTSP URL configured in `cameraServer.py`
- [ ] RTSP URL tested in VLC Media Player
- [ ] Camera server starts without errors
- [ ] HLS stream accessible at http://localhost:8080/stream.m3u8
- [ ] React app running
- [ ] Logged in as Admin user
- [ ] Camera Test page accessible
- [ ] Server status shows "Running"
- [ ] Connect button works
- [ ] Live feed displays
- [ ] Image capture works
- [ ] Downloaded images are valid

## Common Issues

### "Server Not Running"
- Start the Python server: `python cameraServer.py`
- Check port 8080 is not in use
- Verify Python is installed

### "Cannot Connect to Camera"
- Verify RTSP URL in VLC first
- Check camera IP address
- Verify username/password
- Ensure camera is on same network
- Check firewall settings

### "FFmpeg Not Found"
- Install FFmpeg
- Add to PATH environment variable
- Restart terminal
- Verify with: `ffmpeg -version`

### "Video Not Playing"
- Check browser console for errors
- Verify `hls_stream/stream.m3u8` file exists
- Check CORS settings
- Try different browser
- Clear browser cache

## RTSP URL Format

### Generic Format
```
rtsp://[username]:[password]@[ip]:[port]/[path]
```

### URL Encoding
Special characters must be URL-encoded:
- `@` → `%40`
- `#` → `%23`
- `!` → `%21`
- `$` → `%24`

Example:
```
Password: admin@123
Encoded: admin%40123
Final URL: rtsp://admin:admin%40123@192.168.0.56:554/cam/realmonitor
```

## Camera Manufacturer Examples

### Hikvision
```
rtsp://admin:password@192.168.1.100:554/Streaming/Channels/101
```

### Dahua
```
rtsp://admin:password@192.168.1.100:554/cam/realmonitor?channel=1&subtype=0
```

### Axis
```
rtsp://root:password@192.168.1.100:554/axis-media/media.amp
```

### Generic IP Cameras
```
rtsp://admin:password@192.168.1.100:554/stream1
rtsp://admin:password@192.168.1.100:554/live
rtsp://admin:password@192.168.1.100:554/video
```

## Integration with Truck Image Capture

This camera test page can be used to:

1. **Test Camera Setup** - Verify camera works before using in production
2. **Find RTSP URLs** - Discover correct RTSP paths for your cameras
3. **Verify Network** - Test camera accessibility on LAN
4. **Prototype Integration** - Test HLS streaming before integrating with TruckImageCaptureModal

To integrate with `TruckImageCaptureModal.tsx`:
- Use the same HLS server approach
- Configure multiple cameras (one per truck angle)
- Replace MediaDevices API with HLS streams
- Use the same image capture logic

## Architecture

```
┌─────────────────┐
│  RTSP Camera    │ (192.168.0.56:554)
│  (LAN Network)  │
└────────┬────────┘
         │ RTSP Stream
         ▼
┌─────────────────┐
│ Python Server   │ (localhost:8080)
│   (FFmpeg)      │ Converts RTSP → HLS
└────────┬────────┘
         │ HLS Stream (HTTP)
         ▼
┌─────────────────┐
│  Web Browser    │
│   (HLS.js)      │ Plays HLS stream
│  React App      │ Captures images
└─────────────────┘
```

## Security Notes

⚠️ **Important Security Considerations:**

1. **Credentials** - Never commit RTSP credentials to Git
2. **Network** - Use camera on isolated VLAN in production
3. **Access** - Camera test page restricted to Admin role only
4. **HTTPS** - Use HTTPS in production deployment
5. **Firewall** - Only open necessary ports

## Performance Tips

### Reduce Latency
- Decrease segment time in `cameraServer.py`: `-hls_time 1`
- Use TCP transport (already configured)
- Reduce buffer settings in HLS.js config

### Save Bandwidth
- Lower camera resolution
- Reduce frame rate on camera
- Adjust bitrate settings

### Improve Stability
- Use wired network connection
- Ensure adequate server CPU/RAM
- Monitor FFmpeg resource usage

## Support & Documentation

For detailed information, see:
- **`README_CAMERA_INTEGRATION.md`** - Complete integration guide
- **Camera Test Page** - Built-in documentation tabs
- **cameraServer.py** - Server configuration comments

## NPM Scripts

```bash
npm run dev              # Start React dev server
npm run camera-server    # Start Python camera server
npm run dev:full         # Start both servers together (requires concurrently package)
npm run build            # Build for production
```

## Next Steps

1. ✅ Test camera connection
2. ✅ Capture test images
3. ✅ Verify image quality
4. ⬜ Configure multiple cameras (if needed)
5. ⬜ Integrate with TruckImageCaptureModal
6. ⬜ Deploy to production

## Questions?

- Check browser console (F12) for errors
- Review Python server output for FFmpeg errors
- Test RTSP URL in VLC Media Player first
- Verify all prerequisites are installed
- Read the comprehensive guide: `README_CAMERA_INTEGRATION.md`

---

**Ready to Test!** Start the camera server and navigate to the Camera Test page to begin testing your LAN camera integration.
