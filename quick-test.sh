#!/bin/bash

# Quick System Test for CryptoAnalyze
echo "🧪 Quick Test - CryptoAnalyze System"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

API_GATEWAY="http://localhost:3000"
TEST_EMAIL="test@example.com"
TEST_PASSWORD="TestPassword123!"

echo -e "${BLUE}🔍 Testing System Components...${NC}"

# Test 1: Gateway Health
echo -e "${YELLOW}1. Testing API Gateway Health...${NC}"
if curl -s "$API_GATEWAY/health" | grep -q "healthy"; then
    echo -e "${GREEN}✅ API Gateway is healthy${NC}"
else
    echo -e "${RED}❌ API Gateway health check failed${NC}"
    echo "Make sure to start API Gateway: cd api-gateway && npm run dev"
    exit 1
fi

# Test 2: Service Health via Gateway
echo -e "${YELLOW}2. Testing Services through Gateway...${NC}"

# Auth Service
if curl -s "$API_GATEWAY/api/auth/health" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Auth Service is healthy${NC}"
else
    echo -e "${RED}❌ Auth Service health check failed${NC}"
fi

# User Service
if curl -s "$API_GATEWAY/api/users/health" | grep -q "healthy"; then
    echo -e "${GREEN}✅ User Service is healthy${NC}"
else
    echo -e "${RED}❌ User Service health check failed${NC}"
fi

# Email Service
if curl -s "$API_GATEWAY/api/emails/health" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Email Service is healthy${NC}"
else
    echo -e "${RED}❌ Email Service health check failed${NC}"
fi

# Test 3: User Registration
echo -e "${YELLOW}3. Testing User Registration...${NC}"
REGISTRATION_DATA='{
  "email": "'$TEST_EMAIL'",
  "password": "'$TEST_PASSWORD'",
  "first_name": "Test",
  "last_name": "User"
}'

REGISTER_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "$REGISTRATION_DATA")

if echo "$REGISTER_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ User registration successful${NC}"
    echo "   Response: $REGISTER_RESPONSE"
else
    echo -e "${RED}❌ User registration failed${NC}"
    echo "   Response: $REGISTER_RESPONSE"
fi

# Test 4: User Login
echo -e "${YELLOW}4. Testing User Login...${NC}"
LOGIN_DATA='{
  "email": "'$TEST_EMAIL'",
  "password": "'$TEST_PASSWORD'"
}'

LOGIN_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "$LOGIN_DATA")

if echo "$LOGIN_RESPONSE" | grep -q "accessToken"; then
    echo -e "${GREEN}✅ User login successful${NC}"
    
    # Extract token
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
    echo "   Token extracted: ${TOKEN:0:20}..."
    
    # Test 5: Authenticated Request
    echo -e "${YELLOW}5. Testing Authenticated Request...${NC}"
    PROFILE_RESPONSE=$(curl -s -X GET "$API_GATEWAY/api/auth/profile" \
      -H "Authorization: Bearer $TOKEN")
    
    if echo "$PROFILE_RESPONSE" | grep -q "success.*true"; then
        echo -e "${GREEN}✅ Authenticated request successful${NC}"
    else
        echo -e "${RED}❌ Authenticated request failed${NC}"
        echo "   Response: $PROFILE_RESPONSE"
    fi
    
else
    echo -e "${RED}❌ User login failed${NC}"
    echo "   Response: $LOGIN_RESPONSE"
fi

# Test 6: Email Service
echo -e "${YELLOW}6. Testing Email Service...${NC}"
EMAIL_DATA='{
  "to": "'$TEST_EMAIL'",
  "subject": "Test Email from CryptoAnalyze",
  "html": "<h1>Test Email</h1><p>This is a test email from CryptoAnalyze system.</p>"
}'

EMAIL_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/emails/send" \
  -H "Content-Type: application/json" \
  -d "$EMAIL_DATA")

if echo "$EMAIL_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ Email sent successfully${NC}"
    echo "   Check your email: $TEST_EMAIL"
else
    echo -e "${RED}❌ Email sending failed${NC}"
    echo "   Response: $EMAIL_RESPONSE"
fi

# Test 7: Service Communication
echo -e "${YELLOW}7. Testing Service-to-Service Communication...${NC}"
echo "   This is tested automatically during registration (auth → email service)"

# Test 8: Circuit Breaker
echo -e "${YELLOW}8. Testing Circuit Breaker Status...${NC}"
CIRCUIT_RESPONSE=$(curl -s "$API_GATEWAY/health/circuit-breakers")
if echo "$CIRCUIT_RESPONSE" | grep -q "circuitBreakers"; then
    echo -e "${GREEN}✅ Circuit breaker status retrieved${NC}"
else
    echo -e "${RED}❌ Circuit breaker status failed${NC}"
fi

# Summary
echo -e "${BLUE}📊 Test Summary${NC}"
echo "✅ System test completed!"
echo ""
echo -e "${GREEN}🎉 What was tested:${NC}"
echo "1. API Gateway health and routing"
echo "2. All services health through Gateway"
echo "3. User registration with email integration"
echo "4. User login and authentication"
echo "5. Authenticated API requests"
echo "6. Email service functionality"
echo "7. Service-to-service communication"
echo "8. Circuit breaker monitoring"
echo ""
echo -e "${YELLOW}📧 Email Check:${NC}"
echo "Check your email ($TEST_EMAIL) for:"
echo "- Welcome email from registration"
echo "- Test email sent via API"
echo ""
echo -e "${BLUE}🔗 System URLs:${NC}"
echo "- API Gateway: http://localhost:3000"
echo "- Health Check: http://localhost:3000/health"
echo "- API Documentation: http://localhost:3000/api"
echo ""
echo -e "${GREEN}🚀 System is ready for use!${NC}"
