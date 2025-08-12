#!/bin/bash

echo "🚀 Starting Mill Software Development Environment..."

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Check if backend port is available
if check_port 8000; then
    echo "✅ Port 8000 is available for backend"
else
    echo "❌ Backend port 8000 is already in use. Please stop the existing server."
    exit 1
fi

# Check if frontend port is available
if check_port 8080; then
    echo "✅ Port 8080 is available for frontend"
else
    echo "❌ Frontend port 8080 is already in use. Please stop the existing server."
    exit 1
fi

# Start backend server in background
echo "🐍 Starting Django backend server..."
cd ../mill-software-backend-model_update
source ../../venv/bin/activate
python manage.py runserver > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "✅ Backend server started (PID: $BACKEND_PID)"

# Wait a moment for backend to start
sleep 3

# Start frontend server in background
echo "⚛️  Starting React frontend server..."
cd ../mill-software-frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo "✅ Frontend server started (PID: $FRONTEND_PID)"

# Save PIDs for cleanup
echo $BACKEND_PID > ../backend.pid
echo $FRONTEND_PID > ../frontend.pid

echo ""
echo "🎉 Development servers started successfully!"
echo ""
echo "📱 Frontend: http://localhost:8080"
echo "🔧 Backend:  http://localhost:8000"
echo ""
echo "📋 Logs:"
echo "   Backend:  tail -f ../backend.log"
echo "   Frontend: tail -f ../frontend.log"
echo ""
echo "🛑 To stop servers: ./stop-dev.sh"
echo ""

# Wait for user to stop
echo "Press Ctrl+C to stop all servers..."
wait 