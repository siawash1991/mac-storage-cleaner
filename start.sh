#!/bin/bash

# Mac Storage Cleaner - Startup Script
# This script starts both the backend and frontend servers

echo "🚀 Starting Mac Storage Cleaner..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check if Node is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16 or higher."
    exit 1
fi

# Start backend in background
echo "📦 Starting FastAPI backend..."
cd backend
python3 main.py &
BACKEND_PID=$!
echo "✅ Backend running on http://localhost:8000 (PID: $BACKEND_PID)"

# Wait for backend to start
sleep 2

# Start frontend
echo "🎨 Starting React frontend..."
cd ../frontend

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📥 Installing frontend dependencies..."
    npm install
fi

echo "✅ Frontend will run on http://localhost:3000"
echo ""
echo "================================================"
echo "  Mac Storage Cleaner is ready!"
echo "  Open http://localhost:3000 in your browser"
echo "================================================"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

npm run dev

# Cleanup: kill backend when frontend stops
echo ""
echo "🛑 Stopping servers..."
kill $BACKEND_PID
echo "✅ Servers stopped"
