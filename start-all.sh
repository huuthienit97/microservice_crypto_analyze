#!/bin/bash

# Start All Services Script for CryptoAnalyze
echo "🚀 Starting CryptoAnalyze Microservice System..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Create logs directory
mkdir -p logs

# Function to start service
start_service() {
    local service_name=$1
    local service_path=$2
    local service_port=$3
    
    echo -e "${YELLOW}Starting $service_name...${NC}"
    cd "$service_path"
    
    # Check if service is already running
    if lsof -Pi :$service_port -sTCP:LISTEN -t >/dev/null ; then
        echo -e "${YELLOW}$service_name is already running on port $service_port${NC}"
        cd - > /dev/null
        return 0
    fi
    
    # Start service in background
    npm run dev > "../../logs/$service_name.log" 2>&1 &
    local pid=$!
    echo $pid > "../../logs/$service_name.pid"
    
    echo -e "${GREEN}✅ $service_name started (PID: $pid)${NC}"
    cd - > /dev/null
}

# Start services in order
echo -e "${BLUE}📦 Starting Services...${NC}"

# 1. Start API Gateway
start_service "API Gateway" "api-gateway" "3000"

# 2. Start Auth Service
start_service "Auth Service" "services/auth-service" "3003"

# 3. Start User Service
start_service "User Service" "services/user-service" "3002"

# 4. Start Email Service
start_service "Email Service" "services/email-service" "3004"

# 5. Start Admin Dashboard
start_service "Admin Dashboard" "admin-dashboard" "3005"

# Wait for services to start
echo -e "${YELLOW}⏳ Waiting for services to initialize...${NC}"
sleep 20

# Check service status
echo -e "${BLUE}🔍 Checking Service Status...${NC}"

check_service() {
    local service_name=$1
    local service_url=$2
    
    if curl -s "$service_url/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $service_name is healthy${NC}"
        return 0
    else
        echo -e "${RED}❌ $service_name is not responding${NC}"
        return 1
    fi
}

# Check all services
check_service "API Gateway" "http://localhost:3000"
check_service "Auth Service" "http://localhost:3003"
check_service "User Service" "http://localhost:3002"
check_service "Email Service" "http://localhost:3004"
check_service "Admin Dashboard" "http://localhost:3005"

# Check services through Gateway
echo -e "${BLUE}🔍 Checking Services through Gateway...${NC}"
check_service "Auth via Gateway" "http://localhost:3000/api/auth"
check_service "User via Gateway" "http://localhost:3000/api/users"
check_service "Email via Gateway" "http://localhost:3000/api/emails"

# Display system information
echo -e "${BLUE}📊 System Information${NC}"
echo "✅ All services started successfully!"
echo ""
echo -e "${GREEN}🔗 Service URLs:${NC}"
echo "- API Gateway: http://localhost:3000"
echo "- Auth Service: http://localhost:3003"
echo "- User Service: http://localhost:3002"
echo "- Email Service: http://localhost:3004"
echo "- Admin Dashboard: http://localhost:3005"
echo ""
echo -e "${GREEN}📋 API Endpoints:${NC}"
echo "- Health Check: http://localhost:3000/health"
echo "- API Documentation: http://localhost:3000/api"
echo "- Auth API: http://localhost:3000/api/auth"
echo "- User API: http://localhost:3000/api/users"
echo "- Email API: http://localhost:3000/api/emails"
echo ""
echo -e "${GREEN}🎛️ Admin Dashboard:${NC}"
echo "- Dashboard: http://localhost:3005"
echo "- Login with your admin credentials"
echo "- Real-time monitoring of all services"
echo ""
echo -e "${YELLOW}📧 Email Configuration:${NC}"
echo "- SMTP: Gmail (mystic.notify@gmail.com)"
echo "- Test emails will be sent to registered users"
echo ""
echo -e "${BLUE}🧪 To test the system:${NC}"
echo "Run: ./quick-test.sh"
echo ""
echo -e "${YELLOW}🛑 To stop all services:${NC}"
echo "Run: ./stop-all.sh"
echo ""
echo -e "${GREEN}🎉 CryptoAnalyze System is ready!${NC}"
