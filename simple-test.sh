#!/bin/bash

# Simple Test Script for CryptoAnalyze
echo "🧪 Simple Test - CryptoAnalyze System"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔍 Testing Individual Services...${NC}"

# Test 1: Auth Service
echo -e "${YELLOW}1. Testing Auth Service...${NC}"
AUTH_HEALTH=$(curl -s http://localhost:3003/health)
if echo "$AUTH_HEALTH" | grep -q "status"; then
    echo -e "${GREEN}✅ Auth Service is running${NC}"
    echo "   Response: $AUTH_HEALTH"
else
    echo -e "${RED}❌ Auth Service is not responding${NC}"
fi

# Test 2: User Service
echo -e "${YELLOW}2. Testing User Service...${NC}"
USER_HEALTH=$(curl -s http://localhost:3002/health)
if echo "$USER_HEALTH" | grep -q "healthy"; then
    echo -e "${GREEN}✅ User Service is healthy${NC}"
    echo "   Response: $USER_HEALTH"
else
    echo -e "${RED}❌ User Service is not healthy${NC}"
fi

# Test 3: Email Service
echo -e "${YELLOW}3. Testing Email Service...${NC}"
EMAIL_HEALTH=$(curl -s http://localhost:3004/health)
if echo "$EMAIL_HEALTH" | grep -q "status"; then
    echo -e "${GREEN}✅ Email Service is running${NC}"
    echo "   Response: $EMAIL_HEALTH"
else
    echo -e "${RED}❌ Email Service is not responding${NC}"
fi

# Test 4: Direct User Creation
echo -e "${YELLOW}4. Testing Direct User Creation...${NC}"
USER_DATA='{
  "email": "testuser@example.com",
  "first_name": "Test",
  "last_name": "User"
}'

USER_RESPONSE=$(curl -s -X POST http://localhost:3002/api/users/internal/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer internal-service-secret-key" \
  -d "$USER_DATA")

if echo "$USER_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ User created successfully${NC}"
    echo "   Response: $USER_RESPONSE"
else
    echo -e "${YELLOW}⚠️ User creation response: $USER_RESPONSE${NC}"
fi

# Test 5: Direct Email Sending (if email service is running)
echo -e "${YELLOW}5. Testing Direct Email Sending...${NC}"
EMAIL_DATA='{
  "to": "test@example.com",
  "subject": "Test Email from CryptoAnalyze",
  "html": "<h1>Test Email</h1><p>This is a test email from CryptoAnalyze system.</p>"
}'

EMAIL_RESPONSE=$(curl -s -X POST http://localhost:3004/api/emails/send \
  -H "Content-Type: application/json" \
  -d "$EMAIL_DATA")

if echo "$EMAIL_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ Email sent successfully${NC}"
    echo "   Response: $EMAIL_RESPONSE"
else
    echo -e "${YELLOW}⚠️ Email sending response: $EMAIL_RESPONSE${NC}"
fi

# Summary
echo -e "${BLUE}📊 Test Summary${NC}"
echo "✅ Individual service test completed!"
echo ""
echo -e "${GREEN}🎉 Services Status:${NC}"
echo "- Auth Service: $(curl -s http://localhost:3003/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo "- User Service: $(curl -s http://localhost:3002/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo "- Email Service: $(curl -s http://localhost:3004/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo ""
echo -e "${YELLOW}💡 Next Steps:${NC}"
echo "1. Fix any failing services"
echo "2. Start API Gateway when ready"
echo "3. Test full integration"
echo ""
echo -e "${GREEN}🚀 System is partially working!${NC}"
