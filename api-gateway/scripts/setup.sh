#!/bin/bash

# API Gateway Setup Script

echo "🚀 Setting up API Gateway..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p logs

echo "✅ API Gateway setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Start the gateway: npm run dev"
echo "2. Check health: curl http://localhost:3000/health"
echo "3. View API docs: curl http://localhost:3000/api"
echo ""
echo "🔗 Service URLs:"
echo "- API Gateway: http://localhost:3000"
echo "- Auth Service: http://localhost:3000/api/auth"
echo "- User Service: http://localhost:3000/api/users"
echo "- Email Service: http://localhost:3000/api/emails"
echo "- Health Check: http://localhost:3000/health"
echo ""
echo "🔧 Service Communication:"
echo "- All external requests go through Gateway (port 3000)"
echo "- Service-to-service communication via Gateway"
echo "- Internal service headers required for inter-service calls"
echo ""
echo "📊 Monitoring:"
echo "- Health: http://localhost:3000/health"
echo "- Services: http://localhost:3000/health/services"
echo "- Circuit Breakers: http://localhost:3000/health/circuit-breakers"
echo "- Metrics: http://localhost:3000/health/metrics"
