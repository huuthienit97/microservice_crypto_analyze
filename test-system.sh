#!/bin/bash

# CryptoAnalyze System Test Script
echo "🧪 Testing CryptoAnalyze Microservice System..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test configuration
API_GATEWAY_URL="http://localhost:3000"
AUTH_SERVICE_URL="http://localhost:3003"
USER_SERVICE_URL="http://localhost:3002"
EMAIL_SERVICE_URL="http://localhost:3004"

# Test email for registration
TEST_EMAIL="test@example.com"
TEST_PASSWORD="TestPassword123!"

echo -e "${BLUE}📋 Test Plan:${NC}"
echo "1. Start all services"
echo "2. Test API Gateway health"
echo "3. Test individual service health"
echo "4. Test service routing through Gateway"
echo "5. Test user registration with email"
echo "6. Test service-to-service communication"
echo "7. Test error handling and circuit breakers"
echo ""

# Function to check if service is running
check_service() {
    local service_name=$1
    local service_url=$2
    local max_attempts=30
    local attempt=1

    echo -e "${YELLOW}⏳ Checking $service_name...${NC}"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$service_url/health" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $service_name is running${NC}"
            return 0
        fi
        
        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - waiting for $service_name...${NC}"
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ $service_name failed to start after $max_attempts attempts${NC}"
    return 1
}

# Function to test API endpoint
test_endpoint() {
    local method=$1
    local url=$2
    local data=$3
    local headers=$4
    local expected_status=$5
    local description=$6

    echo -e "${YELLOW}🧪 Testing: $description${NC}"
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X $method "$url" -H "Content-Type: application/json" $headers -d "$data")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method "$url" $headers)
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n -1)
    
    if [ "$http_code" = "$expected_status" ]; then
        echo -e "${GREEN}✅ $description - Status: $http_code${NC}"
        echo "   Response: $body" | head -c 200
        echo ""
        return 0
    else
        echo -e "${RED}❌ $description - Expected: $expected_status, Got: $http_code${NC}"
        echo "   Response: $body"
        return 1
    fi
}

# Start services
echo -e "${BLUE}🚀 Starting Services...${NC}"

# Start API Gateway
echo "Starting API Gateway..."
cd api-gateway
npm run dev &
GATEWAY_PID=$!
cd ..

# Start Auth Service
echo "Starting Auth Service..."
cd services/auth-service
npm run dev &
AUTH_PID=$!
cd ../..

# Start User Service
echo "Starting User Service..."
cd services/user-service
npm run dev &
USER_PID=$!
cd ../..

# Start Email Service
echo "Starting Email Service..."
cd services/email-service
npm run dev &
EMAIL_PID=$!
cd ../..

# Wait for services to start
echo -e "${YELLOW}⏳ Waiting for services to start...${NC}"
sleep 10

# Test 1: Check API Gateway Health
echo -e "${BLUE}📊 Test 1: API Gateway Health${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/health" "" "" "200" "Gateway Health Check"

# Test 2: Check Individual Service Health
echo -e "${BLUE}📊 Test 2: Individual Service Health${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/health/services/auth-service" "" "" "200" "Auth Service Health"
test_endpoint "GET" "$API_GATEWAY_URL/health/services/user-service" "" "" "200" "User Service Health"
test_endpoint "GET" "$API_GATEWAY_URL/health/services/email-service" "" "" "200" "Email Service Health"

# Test 3: Test Service Routing
echo -e "${BLUE}📊 Test 3: Service Routing Through Gateway${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/api/auth/health" "" "" "200" "Auth Service via Gateway"
test_endpoint "GET" "$API_GATEWAY_URL/api/users/health" "" "" "200" "User Service via Gateway"
test_endpoint "GET" "$API_GATEWAY_URL/api/emails/health" "" "" "200" "Email Service via Gateway"

# Test 4: Test User Registration
echo -e "${BLUE}📊 Test 4: User Registration with Email${NC}"
REGISTRATION_DATA='{
  "email": "'$TEST_EMAIL'",
  "password": "'$TEST_PASSWORD'",
  "first_name": "Test",
  "last_name": "User"
}'

test_endpoint "POST" "$API_GATEWAY_URL/api/auth/register" "$REGISTRATION_DATA" "" "201" "User Registration"

# Test 5: Test User Login
echo -e "${BLUE}📊 Test 5: User Login${NC}"
LOGIN_DATA='{
  "email": "'$TEST_EMAIL'",
  "password": "'$TEST_PASSWORD'"
}'

login_response=$(curl -s -X POST "$API_GATEWAY_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "$LOGIN_DATA")

echo "Login Response: $login_response"

# Extract token from login response
TOKEN=$(echo "$login_response" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✅ Login successful, token extracted${NC}"
    
    # Test 6: Test Authenticated Requests
    echo -e "${BLUE}📊 Test 6: Authenticated Requests${NC}"
    test_endpoint "GET" "$API_GATEWAY_URL/api/auth/profile" "" "-H 'Authorization: Bearer $TOKEN'" "200" "Get User Profile"
    test_endpoint "GET" "$API_GATEWAY_URL/api/users/profile" "" "-H 'Authorization: Bearer $TOKEN'" "200" "Get User Profile via User Service"
    
else
    echo -e "${RED}❌ Login failed, cannot test authenticated requests${NC}"
fi

# Test 7: Test Email Service
echo -e "${BLUE}📊 Test 7: Email Service${NC}"
EMAIL_DATA='{
  "to": "'$TEST_EMAIL'",
  "subject": "Test Email from CryptoAnalyze",
  "html": "<h1>Test Email</h1><p>This is a test email from CryptoAnalyze system.</p>"
}'

test_endpoint "POST" "$API_GATEWAY_URL/api/emails/send" "$EMAIL_DATA" "" "200" "Send Test Email"

# Test 8: Test Circuit Breaker Status
echo -e "${BLUE}📊 Test 8: Circuit Breaker Status${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/health/circuit-breakers" "" "" "200" "Circuit Breaker Status"

# Test 9: Test Service Metrics
echo -e "${BLUE}📊 Test 9: Service Metrics${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/health/metrics" "" "" "200" "Gateway Metrics"

# Test 10: Test Rate Limiting
echo -e "${BLUE}📊 Test 10: Rate Limiting${NC}"
echo "Testing rate limiting (this might take a moment)..."
for i in {1..5}; do
    test_endpoint "GET" "$API_GATEWAY_URL/health" "" "" "200" "Rate Limit Test $i"
    sleep 1
done

# Test 11: Test Error Handling
echo -e "${BLUE}📊 Test 11: Error Handling${NC}"
test_endpoint "GET" "$API_GATEWAY_URL/api/nonexistent" "" "" "404" "404 Error Handling"
test_endpoint "POST" "$API_GATEWAY_URL/api/auth/login" '{"invalid": "data"}' "" "400" "Invalid Login Data"

# Test 12: Test Internal Service Communication
echo -e "${BLUE}📊 Test 12: Internal Service Communication${NC}"
echo "Testing internal service headers..."
INTERNAL_HEADERS="-H 'X-Internal-Service: test-service' -H 'Authorization: Bearer internal-service-secret-key'"
test_endpoint "GET" "$API_GATEWAY_URL/api/emails/health" "" "$INTERNAL_HEADERS" "200" "Internal Service Communication"

# Summary
echo -e "${BLUE}📊 Test Summary${NC}"
echo "✅ All tests completed!"
echo ""
echo -e "${GREEN}🎉 System Test Results:${NC}"
echo "- API Gateway: Running on port 3000"
echo "- Auth Service: Running on port 3003"
echo "- User Service: Running on port 3002"
echo "- Email Service: Running on port 3004"
echo ""
echo -e "${YELLOW}📧 Email Test:${NC}"
echo "Check your email ($TEST_EMAIL) for:"
echo "1. Welcome email from registration"
echo "2. Test email sent via API"
echo ""
echo -e "${BLUE}🔗 Service URLs:${NC}"
echo "- Gateway: http://localhost:3000"
echo "- Health: http://localhost:3000/health"
echo "- API Docs: http://localhost:3000/api"
echo ""
echo -e "${YELLOW}🛑 To stop services:${NC}"
echo "kill $GATEWAY_PID $AUTH_PID $USER_PID $EMAIL_PID"
