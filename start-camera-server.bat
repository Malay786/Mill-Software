@echo off
echo ============================================================
echo Starting RTSP to HLS Camera Server
echo ============================================================
echo.
echo Server will start on http://localhost:8080
echo Stream URL: http://localhost:8080/stream.m3u8
echo.
echo Press Ctrl+C to stop the server
echo.
echo ============================================================
echo.

python cameraServer.py

pause
