
#!/usr/bin/env python3
"""
RTSP to HLS Converter Daemon
Converts RTSP stream to HLS format and serves it via HTTP
"""

import subprocess
import threading
import os
import signal
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

class CORSHTTPRequestHandler(SimpleHTTPRequestHandler):
    """HTTP Request Handler with CORS enabled"""
    
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()
    
    def log_message(self, format, *args):
        """Show all HTTP requests for debugging"""
        print(f"[HTTP] {format % args}")

class RTSPtoHLSConverter:
    def __init__(self, rtsp_url, output_dir='./hls_stream', http_port=8080):
        self.rtsp_url = rtsp_url
        self.output_dir = Path(output_dir)
        self.http_port = http_port
        self.ffmpeg_process = None
        self.http_server = None
        self.server_thread = None
        
        # Create output directory
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
        # Setup signal handlers for graceful shutdown
        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)
    
    def _signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        print("\nShutting down gracefully...")
        self.stop()
        sys.exit(0)
    
    def start_ffmpeg(self):
        """Start FFmpeg process to convert RTSP to HLS"""
        output_file = self.output_dir / 'stream.m3u8'
        
        # FFmpeg command for RTSP to HLS conversion
        ffmpeg_cmd = [
            'ffmpeg',
            '-rtsp_transport', 'tcp',  # Use TCP for more reliable connection
            '-i', self.rtsp_url,
            '-c:v', 'copy',  # Copy video codec (no re-encoding for better performance)
            '-c:a', 'aac',   # Convert audio to AAC
            '-f', 'hls',
            '-hls_time', '2',  # Each segment is 2 seconds
            '-hls_list_size', '5',  # Keep last 5 segments in playlist
            '-hls_flags', 'delete_segments+append_list',
            '-hls_segment_filename', str(self.output_dir / 'segment%03d.ts'),
            '-loglevel', 'info',  # Show detailed logs for testing
            str(output_file)
        ]
        
        print(f"Starting FFmpeg conversion...")
        print(f"RTSP URL: {self.rtsp_url}")
        print(f"Output directory: {self.output_dir}")
        print(f"FFmpeg command: {' '.join(ffmpeg_cmd)}")
        print("")
        
        try:
            # Don't capture output - let it print to console for testing
            self.ffmpeg_process = subprocess.Popen(
                ffmpeg_cmd,
                stdout=None,  # Show stdout in console
                stderr=None   # Show stderr in console
            )
            print("FFmpeg process started successfully")
            print("Watching for FFmpeg output below...")
            print("-" * 60)
        except FileNotFoundError:
            print("ERROR: FFmpeg not found. Please install FFmpeg:")
            print("  Ubuntu/Debian: sudo apt-get install ffmpeg")
            print("  macOS: brew install ffmpeg")
            print("  Windows: Download from https://ffmpeg.org/download.html")
            sys.exit(1)
        except Exception as e:
            print(f"ERROR starting FFmpeg: {e}")
            sys.exit(1)
    
    def start_http_server(self):
        """Start HTTP server to serve HLS files"""
        os.chdir(self.output_dir)
        
        self.http_server = HTTPServer(('0.0.0.0', self.http_port), CORSHTTPRequestHandler)
        
        def serve():
            print(f"\n[SERVER] HTTP server started on http://localhost:{self.http_port}")
            print(f"[SERVER] Stream URL: http://localhost:{self.http_port}/stream.m3u8")
            print(f"[SERVER] Serving files from: {os.getcwd()}")
            print("-" * 60)
            self.http_server.serve_forever()
        
        self.server_thread = threading.Thread(target=serve, daemon=False)
        self.server_thread.start()
    
    def start(self):
        """Start both FFmpeg and HTTP server"""
        print("="*60)
        print("RTSP to HLS Converter - Testing Mode")
        print("="*60)
        print("")
        
        self.start_ffmpeg()
        self.start_http_server()
        
        print("")
        print("="*60)
        print("✓ Server is running in TESTING MODE")
        print(f"✓ Access stream at: http://localhost:{self.http_port}/stream.m3u8")
        print("✓ All logs will be displayed below")
        print("")
        print("Press Ctrl+C to stop")
        print("="*60)
        print("")
        
        # Keep main thread alive and show all output
        try:
            self.ffmpeg_process.wait()
        except KeyboardInterrupt:
            print("\n\nReceived interrupt signal...")
            pass
    
    def stop(self):
        """Stop FFmpeg and HTTP server"""
        print("\n" + "="*60)
        print("SHUTTING DOWN")
        print("="*60)
        
        if self.ffmpeg_process:
            print("[CLEANUP] Stopping FFmpeg process...")
            self.ffmpeg_process.terminate()
            try:
                self.ffmpeg_process.wait(timeout=5)
                print("[CLEANUP] FFmpeg stopped successfully")
            except subprocess.TimeoutExpired:
                print("[CLEANUP] FFmpeg didn't stop, forcing kill...")
                self.ffmpeg_process.kill()
                print("[CLEANUP] FFmpeg killed")
        
        if self.http_server:
            print("[CLEANUP] Stopping HTTP server...")
            self.http_server.shutdown()
            print("[CLEANUP] HTTP server stopped")
        
        print("[CLEANUP] Cleanup complete")
        print("="*60)


if __name__ == '__main__':
    # Configuration
    # Dahua Camera Authentication
    # Username: admin
    # Password: admin@123
    
    # IMPORTANT: Try these URLs one by one (uncomment to test)
    
    # Option 1: Standard Dahua format with URL encoding
    # RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=0'
    
    # Option 2: Without encoding (some cameras accept it directly)
    RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.41:554/cam/realmonitor?channel=1&subtype=0&unicast=true&proto=Onvif'
    
    # Option 3: Sub stream (lower resolution)
    # RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.56:554/cam/realmonitor?channel=1&subtype=1'
    
    # Option 4: Alternative Dahua path
    # RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.56/live'
    
    # Option 5: Another common Dahua format
    # RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.56:554/h264/ch1/main/av_stream'
    
    # Option 6: Port 8554 (some Dahua cameras use this)
    # RTSP_URL = 'rtsp://admin:admin%40123@192.168.0.56:8554/cam/realmonitor?channel=1&subtype=0'
    
    OUTPUT_DIR = './hls_stream'
    HTTP_PORT = 8888  # Changed from 8080 to avoid conflict with Vite dev server
    
    # Create and start converter
    converter = RTSPtoHLSConverter(
        rtsp_url=RTSP_URL,
        output_dir=OUTPUT_DIR,
        http_port=HTTP_PORT
    )
    
    converter.start()
