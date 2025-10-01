# Mettler Toledo 8142 Pro Plus Connection Guide

This guide will help you connect your Mettler Toledo 8142 Pro Plus weighing machine to the Mill Software application.

## 🔧 Prerequisites

### Hardware Requirements
- Mettler Toledo 8142 Pro Plus weighing machine
- USB-to-Serial adapter (if not built-in)
- USB cable
- Computer with Windows 10/11

### Software Requirements
- Chrome, Edge, or Opera browser (Web Serial API support required)
- Mill Software Frontend application running

## 📋 Step-by-Step Connection Process

### Step 1: Physical Connection

1. **Power on the Mettler Toledo 8142 Pro Plus**
   - Ensure the scale is properly powered
   - Wait for the scale to complete its startup sequence
   - Check that the display shows "0.00" or current weight

2. **Connect USB Cable**
   - Connect the USB cable from the scale to your computer
   - If using a USB-to-Serial adapter, connect it to the scale's serial port first
   - Ensure the connection is secure

3. **Verify Device Recognition**
   - Open Device Manager (Windows + X, then select Device Manager)
   - Look for "Ports (COM & LPT)" section
   - You should see a COM port (e.g., COM3, COM4) for your device
   - Note the COM port number

### Step 2: Browser Setup

1. **Use Supported Browser**
   - Open Chrome, Edge, or Opera (Firefox and Safari don't support Web Serial API)
   - Navigate to your Mill Software application: `http://localhost:8080`

2. **Enable Serial Port Access**
   - The browser will prompt you to allow serial port access
   - Click "Allow" when prompted
   - Grant permission for the specific device

### Step 3: Application Connection

1. **Open Weight Bridge Modal**
   - In the Mill Software application, open any modal that uses weight scanning
   - Look for "Connect Weighbridge" or similar button

2. **Select Serial Port**
   - Click "Connect Weighbridge"
   - A port selection dialog will appear
   - Select the COM port corresponding to your Mettler Toledo 8142
   - Click "Connect"

3. **Automatic Configuration**
   - The application will try different baud rates automatically:
     - 9600 baud (standard)
     - 19200 baud (fast)
     - 4800 baud (slow)
   - Wait for the connection to establish

### Step 4: Verify Connection

1. **Check Connection Status**
   - Look for "Connected" status in the application
   - The device name should appear (e.g., "FTDI FT232 USB-Serial Adapter")

2. **Test Weight Reading**
   - Place a known weight on the scale
   - Click "Scan Weight" or similar button
   - Verify the weight reading appears correctly

## ⚙️ Mettler Toledo 8142 Pro Plus Settings

### Recommended Scale Settings
- **Communication Protocol**: RS-232
- **Baud Rate**: 9600 (default)
- **Data Bits**: 8
- **Stop Bits**: 1
- **Parity**: None
- **Flow Control**: None

### Scale Configuration Commands
The application sends these commands to the scale:
- `S\r\n` - Request stable weight
- `SI\r\n` - Request immediate weight
- `Z\r\n` - Zero the scale
- `T\r\n` - Tare the scale
- `C\r\n` - Clear tare

## 🔍 Troubleshooting

### Common Issues and Solutions

#### 1. "Web Serial API not supported" Error
**Problem**: Browser doesn't support Web Serial API
**Solution**: 
- Use Chrome, Edge, or Opera browser
- Update browser to latest version
- Check browser settings for serial port permissions

#### 2. "Connection Failed" Error
**Problem**: Cannot establish connection to the scale
**Solutions**:
- Check USB cable connection
- Verify COM port in Device Manager
- Try different USB port
- Restart the scale
- Check if another application is using the port

#### 3. "Port is already closed" Error
**Problem**: Serial port connection state issue
**Solution**: 
- This has been fixed in the latest version
- Try disconnecting and reconnecting
- Refresh the browser page

#### 4. "No weight readings received" Error
**Problem**: Scale is connected but not sending data
**Solutions**:
- Check scale power and display
- Verify scale is in correct mode
- Check serial cable connection
- Try different baud rate configuration

#### 5. "Device not recognized" Error
**Problem**: Computer doesn't recognize the USB device
**Solutions**:
- Install USB-to-Serial driver
- Check Device Manager for driver issues
- Try different USB cable
- Update device drivers

### Advanced Troubleshooting

#### Check Connection Diagnostics
The application provides diagnostic information:
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Look for weighbridge connection messages
4. Check for error messages

#### Manual Port Testing
1. Open Device Manager
2. Find your COM port
3. Right-click and select "Properties"
4. Check "Port Settings" tab
5. Verify baud rate and other settings

#### Scale Communication Test
1. Use a serial terminal program (like PuTTY)
2. Connect to the same COM port
3. Send command `S\r\n` (request stable weight)
4. Check if scale responds with weight data

## 📊 Expected Data Format

The Mettler Toledo 8142 Pro Plus sends data in this format:
```
S S     12.34 kg    (stable weight)
S I     12.34 kg    (immediate/unstable weight)
```

Where:
- `S` = Start character
- `S` or `I` = Stable or Immediate
- `12.34` = Weight value
- `kg` = Unit of measurement

## 🔄 Connection States

The application tracks these connection states:
- **Disconnected**: No connection to scale
- **Connecting**: Attempting to establish connection
- **Connected**: Successfully connected and ready
- **Error**: Connection failed or lost

## 📞 Support

If you continue to experience issues:

1. **Check the logs**: Open browser Developer Tools (F12) and check the Console for error messages
2. **Verify hardware**: Ensure the scale is working with other software
3. **Test with different browser**: Try Chrome, Edge, or Opera
4. **Check Windows drivers**: Ensure proper USB-to-Serial drivers are installed
5. **Contact support**: Provide the error messages and diagnostic information

## 🎯 Quick Reference

### Connection Checklist
- [ ] Scale powered on and ready
- [ ] USB cable connected securely
- [ ] COM port visible in Device Manager
- [ ] Using supported browser (Chrome/Edge/Opera)
- [ ] Serial port permissions granted
- [ ] Application connection successful
- [ ] Weight reading test passed

### Common COM Ports
- COM3, COM4, COM5, COM6 (most common)
- Check Device Manager for exact port number
- Port number may change when reconnecting

### Supported USB-to-Serial Adapters
- FTDI FT232 (most reliable)
- Prolific PL2303
- Silicon Labs CP210x
- CH340/CH341
- Mettler Toledo Scale Interface

Remember: The application will automatically try different configurations, so you don't need to manually set baud rates or other serial parameters.
