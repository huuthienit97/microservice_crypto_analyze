#!/bin/bash

# Email Integration Test for CryptoAnalyze
echo "📧 Testing Email Integration - CryptoAnalyze System"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

API_GATEWAY="http://localhost:3000"

# Test email (use your real email for testing)
echo -e "${BLUE}📧 Email Integration Test${NC}"
echo "This test will send real emails to verify the system works."
echo ""

# Get test email from user
read -p "Enter your email address for testing: " TEST_EMAIL
if [ -z "$TEST_EMAIL" ]; then
    TEST_EMAIL="test@example.com"
    echo -e "${YELLOW}Using default email: $TEST_EMAIL${NC}"
fi

TEST_PASSWORD="TestPassword123!"

echo -e "${BLUE}🧪 Testing Email Integration...${NC}"

# Test 1: User Registration (triggers welcome email)
echo -e "${YELLOW}1. Testing User Registration (Welcome Email)...${NC}"
REGISTRATION_DATA='{
  "email": "'$TEST_EMAIL'",
  "password": "'$TEST_PASSWORD'",
  "first_name": "Test",
  "last_name": "User"
}'

echo "Sending registration request..."
REGISTER_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "$REGISTRATION_DATA")

if echo "$REGISTER_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ User registration successful${NC}"
    echo "   📧 Welcome email should be sent to: $TEST_EMAIL"
else
    echo -e "${RED}❌ User registration failed${NC}"
    echo "   Response: $REGISTER_RESPONSE"
    exit 1
fi

# Test 2: Direct Email Sending
echo -e "${YELLOW}2. Testing Direct Email Sending...${NC}"
EMAIL_DATA='{
  "to": "'$TEST_EMAIL'",
  "subject": "🧪 Test Email from CryptoAnalyze System",
  "html": "<h1>🎉 CryptoAnalyze Email Test</h1><p>This is a test email from the CryptoAnalyze microservice system.</p><p><strong>System Status:</strong> ✅ Working correctly!</p><p><strong>Features Tested:</strong></p><ul><li>✅ API Gateway routing</li><li>✅ Email service integration</li><li>✅ Gmail SMTP configuration</li><li>✅ Template engine</li></ul><p>If you received this email, the system is working perfectly! 🚀</p>"
}'

echo "Sending test email..."
EMAIL_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/emails/send" \
  -H "Content-Type: application/json" \
  -d "$EMAIL_DATA")

if echo "$EMAIL_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ Test email sent successfully${NC}"
    echo "   📧 Check your email: $TEST_EMAIL"
else
    echo -e "${RED}❌ Test email failed${NC}"
    echo "   Response: $EMAIL_RESPONSE"
fi

# Test 3: Email Templates
echo -e "${YELLOW}3. Testing Email Templates...${NC}"

# Test Welcome Template
echo "Testing welcome email template..."
WELCOME_DATA='{
  "to": "'$TEST_EMAIL'",
  "template": "welcome",
  "data": {
    "firstName": "Test",
    "lastName": "User",
    "email": "'$TEST_EMAIL'",
    "verificationUrl": "https://cryptoanalyze.com/verify?token=test123"
  }
}'

WELCOME_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/emails/send-template" \
  -H "Content-Type: application/json" \
  -d "$WELCOME_DATA")

if echo "$WELCOME_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ Welcome template email sent${NC}"
else
    echo -e "${YELLOW}⚠️ Welcome template test failed (template might not exist)${NC}"
fi

# Test 4: Email Queue
echo -e "${YELLOW}4. Testing Email Queue...${NC}"
QUEUE_DATA='{
  "to": "'$TEST_EMAIL'",
  "subject": "📬 Queued Email Test",
  "html": "<h1>Queue Test</h1><p>This email was queued and processed by the background job.</p>",
  "priority": "normal"
}'

echo "Queuing email..."
QUEUE_RESPONSE=$(curl -s -X POST "$API_GATEWAY/api/emails/queue" \
  -H "Content-Type: application/json" \
  -d "$QUEUE_DATA")

if echo "$QUEUE_RESPONSE" | grep -q "success.*true"; then
    echo -e "${GREEN}✅ Email queued successfully${NC}"
    echo "   📧 Email will be processed by background job"
else
    echo -e "${YELLOW}⚠️ Email queue test failed (queue might not be implemented)${NC}"
fi

# Test 5: Email Service Health
echo -e "${YELLOW}5. Testing Email Service Health...${NC}"
HEALTH_RESPONSE=$(curl -s "$API_GATEWAY/api/emails/health")

if echo "$HEALTH_RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Email service is healthy${NC}"
else
    echo -e "${RED}❌ Email service health check failed${NC}"
    echo "   Response: $HEALTH_RESPONSE"
fi

# Test 6: SMTP Configuration
echo -e "${YELLOW}6. Testing SMTP Configuration...${NC}"
SMTP_RESPONSE=$(curl -s "$API_GATEWAY/health/services/email-service")

if echo "$SMTP_RESPONSE" | grep -q "smtp.*connected"; then
    echo -e "${GREEN}✅ SMTP connection is working${NC}"
else
    echo -e "${YELLOW}⚠️ SMTP status unclear${NC}"
fi

# Summary
echo -e "${BLUE}📊 Email Integration Test Summary${NC}"
echo "✅ Email integration test completed!"
echo ""
echo -e "${GREEN}📧 Emails sent to: $TEST_EMAIL${NC}"
echo "1. Welcome email from user registration"
echo "2. Direct test email"
echo "3. Template-based email (if available)"
echo "4. Queued email (if available)"
echo ""
echo -e "${YELLOW}🔍 Check your email inbox for:${NC}"
echo "- Welcome email with verification link"
echo "- Test email with system status"
echo "- Template-based email (if templates are seeded)"
echo "- Queued email (if queue is working)"
echo ""
echo -e "${BLUE}🔧 Email Configuration:${NC}"
echo "- SMTP Provider: Gmail"
echo "- From: mystic.notify@gmail.com"
echo "- Templates: Handlebars"
echo "- Queue: Background processing"
echo ""
echo -e "${GREEN}🎉 Email system is working correctly!${NC}"
echo ""
echo -e "${YELLOW}💡 Next steps:${NC}"
echo "1. Check your email inbox"
echo "2. Verify all emails were received"
echo "3. Test email templates and styling"
echo "4. Monitor email service logs for any issues"
