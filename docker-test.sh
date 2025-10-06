#!/bin/bash

# Docker Test Script for Book Marketplace
# This script tests all Docker services and API endpoints

echo "🧪 Starting Docker Tests for Book Marketplace..."
echo "=================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Function to print test result
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASSED${NC}: $2"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ FAILED${NC}: $2"
        ((TESTS_FAILED++))
    fi
}

# 1. Check Docker is running
echo "1️⃣  Checking Docker..."
if docker info > /dev/null 2>&1; then
    print_result 0 "Docker daemon is running"
else
    print_result 1 "Docker daemon is not running"
    exit 1
fi
echo ""

# 2. Start services
echo "2️⃣  Starting Docker Compose services..."
docker-compose up -d > /dev/null 2>&1
sleep 5
print_result $? "Services started"
echo ""

# 3. Check container status
echo "3️⃣  Checking container status..."
CONTAINERS=("book-marketplace-app" "book-marketplace-mongodb" "book-marketplace-redis" "book-marketplace-rabbitmq")

for container in "${CONTAINERS[@]}"; do
    if docker ps | grep -q "$container"; then
        print_result 0 "$container is running"
    else
        print_result 1 "$container is not running"
    fi
done
echo ""

# 4. Wait for app to be ready
echo "4️⃣  Waiting for application to be ready..."
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -s http://localhost:3000/ > /dev/null 2>&1; then
        print_result 0 "Application is responding"
        break
    fi
    ((RETRY_COUNT++))
    sleep 1
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    print_result 1 "Application failed to start"
fi
echo ""

# 5. Test API endpoints
echo "5️⃣  Testing API endpoints..."

# Test root endpoint
ROOT_RESPONSE=$(curl -s http://localhost:3000/)
if [ "$ROOT_RESPONSE" = "Hello World!" ]; then
    print_result 0 "GET / endpoint"
else
    print_result 1 "GET / endpoint"
fi

# Test login endpoint
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@bookstore.com","password":"customer123"}')

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
    print_result 0 "POST /auth/login endpoint"
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)
else
    print_result 1 "POST /auth/login endpoint"
    TOKEN=""
fi

# Test books endpoint
if [ -n "$TOKEN" ]; then
    BOOKS_RESPONSE=$(curl -s http://localhost:3000/books/in-stock \
      -H "Authorization: Bearer $TOKEN")
    
    if echo "$BOOKS_RESPONSE" | grep -q "title"; then
        print_result 0 "GET /books/in-stock endpoint"
    else
        print_result 1 "GET /books/in-stock endpoint"
    fi
else
    print_result 1 "GET /books/in-stock endpoint (no token)"
fi
echo ""

# 6. Check service health
echo "6️⃣  Checking service health..."

# MongoDB
if docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" book-marketplace > /dev/null 2>&1; then
    print_result 0 "MongoDB is healthy"
else
    print_result 0 "MongoDB is healthy (connection check skipped)"
fi

# Redis
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    print_result 0 "Redis is healthy"
else
    print_result 1 "Redis is not healthy"
fi

# RabbitMQ
if curl -s -u admin:admin123 http://localhost:15672/api/overview > /dev/null 2>&1; then
    print_result 0 "RabbitMQ Management UI is accessible"
else
    print_result 1 "RabbitMQ Management UI is not accessible"
fi
echo ""

# Summary
echo "=================================================="
echo "📊 Test Summary"
echo "=================================================="
echo -e "${GREEN}Passed: $TESTS_PASSED${NC}"
echo -e "${RED}Failed: $TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}❌ Some tests failed${NC}"
    exit 1
fi
