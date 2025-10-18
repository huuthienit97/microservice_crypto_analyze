#!/bin/bash

# Admin Dashboard Startup Script
echo "Starting CryptoAnalyze Admin Dashboard..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "Error: npm is not installed. Please install npm first."
    exit 1
fi

# Navigate to admin-dashboard directory
cd "$(dirname "$0")/.."

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Set environment variables
export PORT=${PORT:-3005}
export REACT_APP_API_GATEWAY_URL=${REACT_APP_API_GATEWAY_URL:-http://localhost:3000}
export REACT_APP_REFRESH_INTERVAL=${REACT_APP_REFRESH_INTERVAL:-5000}

echo "Environment:"
echo "  PORT: $PORT"
echo "  REACT_APP_API_GATEWAY_URL: $REACT_APP_API_GATEWAY_URL"
echo "  REACT_APP_REFRESH_INTERVAL: $REACT_APP_REFRESH_INTERVAL"

# Start the development server
echo "Starting React development server on port $PORT..."
npm start
