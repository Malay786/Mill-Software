#!/bin/bash

echo "🛑 Stopping Mill Software Development Environment..."

# Stop backend server
if [ -f ../backend.pid ]; then
    BACKEND_PID=$(cat ../backend.pid)
    if kill -0 $BACKEND_PID 2>/dev/null; then
        echo "🐍 Stopping Django backend server (PID: $BACKEND_PID)..."
        kill $BACKEND_PID
        echo "✅ Backend server stopped"
    else
        echo "⚠️  Backend server already stopped"
    fi
    rm -f ../backend.pid
else
    echo "⚠️  No backend PID file found"
fi

# Stop frontend server
if [ -f ../frontend.pid ]; then
    FRONTEND_PID=$(cat ../frontend.pid)
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        echo "⚛️  Stopping React frontend server (PID: $FRONTEND_PID)..."
        kill $FRONTEND_PID
        echo "✅ Frontend server stopped"
    else
        echo "⚠️  Frontend server already stopped"
    fi
    rm -f ../frontend.pid
else
    echo "⚠️  No frontend PID file found"
fi

# Clean up log files
echo "🧹 Cleaning up log files..."
rm -f ../backend.log ../frontend.log

echo "🎉 All development servers stopped successfully!" 