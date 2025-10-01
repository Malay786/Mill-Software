# Mill Software Frontend - Windows Setup Guide

This guide will help you set up the Mill Software Frontend application on your Windows system.

## Prerequisites

- Windows 10 or later
- Internet connection for downloading dependencies

## Quick Setup (Recommended)

1. **Install Node.js:**
   - Download Node.js from [https://nodejs.org/](https://nodejs.org/)
   - Choose the LTS (Long Term Support) version
   - Download the Windows Installer (.msi)
   - Run the installer and follow the instructions
   - **Important:** Make sure to check "Add to PATH" during installation
   - Restart your command prompt/PowerShell after installation

2. **Run the setup script:**
   ```cmd
   setup.bat
   ```
   This will automatically install all dependencies and verify your installation.

3. **Start the development server:**
   ```cmd
   start-dev.bat
   ```

4. **Open your browser:**
   - Navigate to [http://localhost:8080](http://localhost:8080)
   - The application should load and be ready to use

## Manual Setup (Alternative)

If you prefer to set up manually or the batch files don't work:

1. **Install Node.js** (as described above)

2. **Open PowerShell or Command Prompt** in the project directory

3. **Install dependencies:**
   ```cmd
   npm install
   ```

4. **Start the development server:**
   ```cmd
   npm run dev
   ```

5. **Open your browser** and go to [http://localhost:8080](http://localhost:8080)

## Available Scripts

- `setup.bat` - Complete setup (install dependencies)
- `start-dev.bat` - Start development server
- `stop-dev.bat` - Stop development server
- `npm run dev` - Start development server (manual)
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Troubleshooting

### Node.js not found
- Make sure Node.js is installed and added to PATH
- Restart your command prompt/PowerShell after installation
- Try running `node --version` to verify installation

### Port 8080 already in use
- Another application is using port 8080
- Close other development servers or change the port in `vite.config.ts`
- Use `stop-dev.bat` to stop any running servers

### Dependencies installation fails
- Check your internet connection
- Try clearing npm cache: `npm cache clean --force`
- Delete `node_modules` folder and `package-lock.json`, then run `npm install` again

### Permission issues
- Run PowerShell as Administrator
- Or use Command Prompt instead of PowerShell

## Project Structure

```
mill-software-frontend-pobatch1/
├── src/                    # Source code
│   ├── components/         # React components
│   ├── pages/             # Page components
│   ├── store/             # Redux store
│   └── services/          # API services
├── public/                # Static assets
├── setup.bat             # Windows setup script
├── start-dev.bat         # Start development server
├── stop-dev.bat          # Stop development server
└── package.json          # Project dependencies
```

## Development

The application is built with:
- **React 18** - Frontend framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Redux Toolkit** - State management

## Backend Integration

The frontend is configured to connect to a backend API at `http://172.21.224.39:8000`. The proxy configuration in `vite.config.ts` automatically forwards `/api` requests to the backend.

## Support

If you encounter any issues:
1. Check this troubleshooting guide
2. Verify Node.js installation
3. Check the console for error messages
4. Ensure all dependencies are installed correctly

## Next Steps

After successful setup:
1. The application will be available at [http://localhost:8080](http://localhost:8080)
2. You can start developing by editing files in the `src/` directory
3. Changes will automatically reload in the browser
4. Use `stop-dev.bat` or Ctrl+C to stop the development server

