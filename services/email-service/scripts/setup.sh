#!/bin/bash

# Email Service Setup Script

echo "🚀 Setting up Email Service..."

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

# Run database migration and seed templates
echo "🗄️ Running database migration and seeding templates..."
npm run migrate

echo "✅ Email Service setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Start the service: npm run dev"
echo "2. Check health: curl http://localhost:3004/health"
echo "3. Test email sending: curl -X POST http://localhost:3004/api/emails/send \\"
echo "   -H 'Content-Type: application/json' \\"
echo "   -d '{\"to\":\"test@example.com\",\"subject\":\"Test\",\"html\":\"<h1>Test Email</h1>\"}'"
echo ""
echo "🔗 Service URLs:"
echo "- Email Service: http://localhost:3004"
echo "- Health Check: http://localhost:3004/health"
echo "- API Docs: http://localhost:3004/"
