#!/bin/bash

# Stop All Services Script for CryptoAnalyze
echo "🛑 Stopping CryptoAnalyze Microservice System..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Function to stop service
stop_service() {
    local service_name=$1
    local service_port=$2
    
    echo -e "${YELLOW}Stopping $service_name...${NC}"
    
    # Find and kill process by port
    local pid=$(lsof -Pi :$service_port -sTCP:LISTEN -t 2>/dev/null)
    
    if [ -n "$pid" ]; then
        kill $pid 2>/dev/null
        echo -e "${GREEN}✅ $service_name stopped (PID: $pid)${NC}"
    else
        echo -e "${YELLOW}$service_name was not running${NC}"
    fi
}

# Stop services
echo -e "${BLUE}🛑 Stopping Services...${NC}"

# Stop API Gateway
stop_service "API Gateway" "3000"

# Stop Auth Service
stop_service "Auth Service" "3003"

# Stop User Service
stop_service "User Service" "3002"

# Stop Email Service
stop_service "Email Service" "3004"

# Kill any remaining Node.js processes related to our services
echo -e "${YELLOW}Cleaning up remaining processes...${NC}"
pkill -f "api-gateway" 2>/dev/null
pkill -f "auth-service" 2>/dev/null
pkill -f "user-service" 2>/dev/null
pkill -f "email-service" 2>/dev/null

# Remove PID files
rm -f logs/*.pid 2>/dev/null

echo -e "${GREEN}✅ All services stopped successfully!${NC}"
echo ""
echo -e "${BLUE}📊 System Status:${NC}"
echo "- API Gateway: Stopped"
echo "- Auth Service: Stopped"
echo "- User Service: Stopped"
echo "- Email Service: Stopped"
echo ""
echo -e "${YELLOW}💡 To start services again:${NC}"
echo "Run: ./start-all.sh"
