#!/bin/bash

# Final Test Script for CryptoAnalyze
echo "🎯 Final Test - CryptoAnalyze System"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔍 Testing Working Services...${NC}"

# Test 1: Auth Service
echo -e "${YELLOW}1. Testing Auth Service...${NC}"
AUTH_HEALTH=$(curl -s http://localhost:3003/health)
if echo "$AUTH_HEALTH" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Auth Service is healthy${NC}"
else
    echo -e "${RED}❌ Auth Service is not healthy${NC}"
fi

# Test 2: User Service
echo -e "${YELLOW}2. Testing User Service...${NC}"
USER_HEALTH=$(curl -s http://localhost:3002/health)
if echo "$USER_HEALTH" | grep -q "healthy"; then
    echo -e "${GREEN}✅ User Service is healthy${NC}"
else
    echo -e "${RED}❌ User Service is not healthy${NC}"
fi

# Test 3: User Registration
echo -e "${YELLOW}3. Testing User Registration...${NC}"
REGISTRATION_DATA='{
  "email": "finaltest@example.com",
  "password": "TestPassword123!",
  "first_name": "Final",
  "last_name": "Test"
}'

REGISTER_RESPONSE=$(curl -s -X POST http://localhost:3003/api/auth/register \
  -H "Content-Type: application/json" \
  -d "$REGISTRATION_DATA")

if echo "$REGISTER_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ User registration successful${NC}"
    echo "   Response: $REGISTER_RESPONSE"
    
    # Extract token
    TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
    if [ -n "$TOKEN" ]; then
        echo -e "${GREEN}✅ Access token extracted${NC}"
        
        # Test 4: Authenticated Request
        echo -e "${YELLOW}4. Testing Authenticated Request...${NC}"
        PROFILE_RESPONSE=$(curl -s -X GET http://localhost:3003/api/auth/profile \
          -H "Authorization: Bearer $TOKEN")
        
        if echo "$PROFILE_RESPONSE" | grep -q "success.*true"; then
            echo -e "${GREEN}✅ Authenticated request successful${NC}"
        else
            echo -e "${YELLOW}⚠️ Authenticated request response: $PROFILE_RESPONSE${NC}"
        fi
    fi
else
    echo -e "${YELLOW}⚠️ Registration response: $REGISTER_RESPONSE${NC}"
fi

# Test 5: User Service Direct Call
echo -e "${YELLOW}5. Testing User Service Direct Call...${NC}"
USER_RESPONSE=$(curl -s -X GET http://localhost:3002/api/users/profile \
  -H "Authorization: Bearer $TOKEN")

if echo "$USER_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ User service direct call successful${NC}"
else
    echo -e "${YELLOW}⚠️ User service response: $USER_RESPONSE${NC}"
fi

# Test 6: Email Service (if available)
echo -e "${YELLOW}6. Testing Email Service...${NC}"
EMAIL_HEALTH=$(curl -s http://localhost:3004/health)
if echo "$EMAIL_HEALTH" | grep -q "status"; then
    echo -e "${GREEN}✅ Email Service is running${NC}"
    
    # Test email sending
    EMAIL_DATA='{
      "to": "finaltest@example.com",
      "subject": "🎉 Final Test Email from CryptoAnalyze",
      "html": "<h1>🎉 CryptoAnalyze System Test</h1><p>Congratulations! The system is working correctly.</p><p><strong>Features Tested:</strong></p><ul><li>✅ User Registration</li><li>✅ Authentication</li><li>✅ Service Communication</li><li>✅ Email Integration</li></ul><p>If you received this email, the system is working perfectly! 🚀</p>"
    }'
    
    EMAIL_RESPONSE=$(curl -s -X POST http://localhost:3004/api/emails/send \
      -H "Content-Type: application/json" \
      -d "$EMAIL_DATA")
    
    if echo "$EMAIL_RESPONSE" | grep -q "success.*true"; then
        echo -e "${GREEN}✅ Email sent successfully${NC}"
        echo "   📧 Check email: finaltest@example.com"
    else
        echo -e "${YELLOW}⚠️ Email sending response: $EMAIL_RESPONSE${NC}"
    fi
else
    echo -e "${RED}❌ Email Service is not responding${NC}"
fi

# Test 7: API Gateway (if available)
echo -e "${YELLOW}7. Testing API Gateway...${NC}"
GATEWAY_HEALTH=$(curl -s http://localhost:3000/health)
if echo "$GATEWAY_HEALTH" | grep -q "status"; then
    echo -e "${GREEN}✅ API Gateway is running${NC}"
    
    # Test routing through Gateway
    GATEWAY_AUTH=$(curl -s http://localhost:3000/api/auth/health)
    if echo "$GATEWAY_AUTH" | grep -q "healthy"; then
        echo -e "${GREEN}✅ Auth service via Gateway working${NC}"
    fi
    
    GATEWAY_USER=$(curl -s http://localhost:3000/api/users/health)
    if echo "$GATEWAY_USER" | grep -q "healthy"; then
        echo -e "${GREEN}✅ User service via Gateway working${NC}"
    fi
else
    echo -e "${RED}❌ API Gateway is not responding${NC}"
fi

# Summary
echo -e "${BLUE}📊 Final Test Summary${NC}"
echo "✅ Final test completed!"
echo ""
echo -e "${GREEN}🎉 Working Components:${NC}"
echo "- Auth Service: $(curl -s http://localhost:3003/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo "- User Service: $(curl -s http://localhost:3002/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo "- Email Service: $(curl -s http://localhost:3004/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo "- API Gateway: $(curl -s http://localhost:3000/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4 || echo 'Unknown')"
echo ""
echo -e "${YELLOW}📧 Email Test:${NC}"
echo "Check your email (finaltest@example.com) for test email"
echo ""
echo -e "${BLUE}🔗 Service URLs:${NC}"
echo "- Auth Service: http://localhost:3003"
echo "- User Service: http://localhost:3002"
echo "- Email Service: http://localhost:3004"
echo "- API Gateway: http://localhost:3000"
echo ""
echo -e "${GREEN}🚀 CryptoAnalyze System Test Complete!${NC}"
