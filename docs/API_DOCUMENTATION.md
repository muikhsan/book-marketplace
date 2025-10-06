# Book Marketplace API Documentation

## Quick Start Guide

### 1. Prerequisites
Ensure the following services are running:

```bash
# MongoDB
mongod --dbpath /path/to/data

# Redis
redis-server

# RabbitMQ
rabbitmq-server
```

### 2. Setup
```bash
# Install dependencies
npm install

# Build the project
npm run build

# Seed the database (creates test users and books)
npm run seed

# Start development server
npm run start:dev
```

### 3. Test Credentials
After seeding, you can use:
- **Admin**: `admin@bookstore.com` / `admin123`
- **Customer**: `customer@bookstore.com` / `customer123`

## API Workflow Examples

### Customer Workflow

#### 1. Register & Login
```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newcustomer@example.com",
    "password": "password123",
    "role": "customer"
  }'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@bookstore.com",
    "password": "customer123"
  }'

# Response will include access_token - save this for subsequent requests
```

#### 2. Browse Books
```bash
# Get books in stock
curl -X GET http://localhost:3000/books/in-stock \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Get specific book details
curl -X GET http://localhost:3000/books/:bookId \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### 3. Shopping Cart
```bash
# View cart
curl -X GET http://localhost:3000/cart \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Add to cart
curl -X POST http://localhost:3000/cart/add \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bookId": "BOOK_OBJECT_ID",
    "quantity": 2
  }'

# Remove from cart
curl -X DELETE http://localhost:3000/cart/remove \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bookId": "BOOK_OBJECT_ID"
  }'
```

#### 4. Checkout
```bash
# Checkout (creates transaction and publishes to RabbitMQ)
curl -X POST http://localhost:3000/transactions/checkout \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# View my transactions
curl -X GET http://localhost:3000/transactions/my-transactions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Admin Workflow

#### 1. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bookstore.com",
    "password": "admin123"
  }'
```

#### 2. Book Management
```bash
# Get all books (including out-of-stock)
curl -X GET http://localhost:3000/books \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Add new book
curl -X POST http://localhost:3000/books \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "New Book Title",
    "author": "Author Name",
    "description": "Book description",
    "price": 29.99,
    "stock": 100
  }'

# Update book
curl -X PATCH http://localhost:3000/books/:bookId \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Title",
    "price": 34.99
  }'

# Update stock (add 50 books)
curl -X PATCH http://localhost:3000/books/:bookId/stock \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quantity": 50
  }'

# Update stock (remove 20 books)
curl -X PATCH http://localhost:3000/books/:bookId/stock \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quantity": -20
  }'

# Delete book (soft delete)
curl -X DELETE http://localhost:3000/books/:bookId \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### 3. Transaction Management
```bash
# View all transactions
curl -X GET http://localhost:3000/transactions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Get specific transaction
curl -X GET http://localhost:3000/transactions/:transactionId \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### 4. Sales Reports
```bash
# Get sales report
curl -X GET http://localhost:3000/books/sales-report \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Response includes:
# - Books with total sold, stock remaining, and revenue
# - Summary with total revenue and books sold
```

### Payment Callback (Webhook)

```bash
# Update payment status (called by payment service)
curl -X POST http://localhost:3000/transactions/payment-callback \
  -H "Content-Type: application/json" \
  -d '{
    "transactionId": "TRANSACTION_OBJECT_ID",
    "status": "success",
    "notes": "Payment completed successfully"
  }'

# Status can be: "pending", "success", or "failed"
```

## API Endpoints Reference

### Authentication Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| POST | /auth/register | No | - | Register new user |
| POST | /auth/login | No | - | Login and get access token |
| POST | /auth/logout | Yes | Both | Logout and invalidate session |

### Books Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| GET | /books | Yes | Both | Get all books (admin) or in-stock (customer) |
| GET | /books/in-stock | Yes | Customer | Get only in-stock books |
| GET | /books/:id | Yes | Both | Get book details |
| GET | /books/sales-report | Yes | Admin | Get sales report |
| POST | /books | Yes | Admin | Add new book |
| PATCH | /books/:id | Yes | Admin | Update book details |
| PATCH | /books/:id/stock | Yes | Admin | Update book stock |
| DELETE | /books/:id | Yes | Admin | Delete book (soft delete) |

### Cart Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| GET | /cart | Yes | Customer | Get user's cart |
| POST | /cart/add | Yes | Customer | Add item to cart |
| DELETE | /cart/remove | Yes | Customer | Remove item from cart |

### Transaction Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| POST | /transactions/checkout | Yes | Customer | Checkout cart |
| POST | /transactions/payment-callback | No | - | Update payment status |
| GET | /transactions | Yes | Admin | Get all transactions |
| GET | /transactions/my-transactions | Yes | Customer | Get user transactions |
| GET | /transactions/:id | Yes | Both | Get transaction details |

## Data Models

### User
```typescript
{
  email: string,
  password: string (hashed),
  role: "customer" | "admin",
  activeDeviceToken?: string,
  lastLoginAt?: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Book
```typescript
{
  title: string,
  author: string,
  description?: string,
  price: number,
  stock: number,
  isActive: boolean,
  totalSold: number,
  createdAt: Date,
  updatedAt: Date
}
```

### Cart
```typescript
{
  userId: ObjectId,
  items: [{
    bookId: ObjectId,
    quantity: number,
    price: number
  }],
  totalAmount: number,
  createdAt: Date,
  updatedAt: Date
}
```

### Transaction
```typescript
{
  userId: ObjectId,
  items: [{
    bookId: ObjectId,
    title: string,
    quantity: number,
    price: number,
    subtotal: number
  }],
  totalAmount: number,
  paymentStatus: "pending" | "success" | "failed",
  paymentDate?: Date,
  notes?: string,
  createdAt: Date,
  updatedAt: Date
}
```

## Error Handling

All errors follow this format:
```json
{
  "statusCode": 400,
  "timestamp": "2025-10-04T10:30:00.000Z",
  "path": "/api/endpoint",
  "method": "POST",
  "message": "Error description"
}
```

### Common HTTP Status Codes
- **200**: Success
- **201**: Created
- **400**: Bad Request (validation error, business logic error)
- **401**: Unauthorized (invalid or expired token)
- **403**: Forbidden (insufficient permissions)
- **404**: Not Found
- **409**: Conflict (duplicate email, etc.)
- **429**: Too Many Requests (rate limit exceeded)
- **500**: Internal Server Error

## Security Features

### Single Device Session
- Each user can only be logged in on one device at a time
- Logging in from a new device automatically logs out the previous session
- Token validation checks Redis for active session

### Rate Limiting
- Default: 10 requests per minute per IP
- Returns 429 status code when limit exceeded
- Configurable via environment variables

### Race Condition Prevention
- Redis locks used for:
  - Stock updates
  - Checkout process
- Prevents duplicate transactions and overselling

### Password Security
- Bcrypt hashing with 10 rounds
- Passwords never returned in responses
- Minimum 6 characters required

## RabbitMQ Integration

After successful checkout, a message is published to the payment queue:

```json
{
  "transactionId": "string",
  "userId": "string",
  "amount": 123.45,
  "timestamp": "2025-10-04T10:30:00.000Z"
}
```

Payment service should:
1. Consume from `payment_queue`
2. Process payment
3. Call payment callback endpoint with result

## Development Tips

### Environment Variables
Always configure `.env` before running:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/book-marketplace
JWT_SECRET=your-super-secret-key
JWT_EXPIRATION=1h
REDIS_HOST=localhost
REDIS_PORT=6379
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_QUEUE_PAYMENT=payment_queue
THROTTLE_TTL=60
THROTTLE_LIMIT=10
```

### Testing with Postman
1. Import the API endpoints into Postman
2. Set up an environment variable for `access_token`
3. Use the login endpoint to get a token
4. Set the token as the environment variable
5. Use `{{access_token}}` in Authorization headers

### Database Management
```bash
# Seed database
npm run seed

# Connect to MongoDB
mongosh book-marketplace

# View collections
show collections

# Clear all data
db.users.deleteMany({})
db.books.deleteMany({})
db.carts.deleteMany({})
db.transactions.deleteMany({})
db.errorlogs.deleteMany({})
```

## Troubleshooting

### Cannot connect to MongoDB
- Ensure MongoDB is running: `mongod --dbpath /path/to/data`
- Check connection string in `.env`

### Cannot connect to Redis
- Ensure Redis is running: `redis-server`
- Check host and port in `.env`
- Test connection: `redis-cli ping` (should return PONG)

### Cannot connect to RabbitMQ
- Ensure RabbitMQ is running: `rabbitmq-server`
- Check connection URL in `.env`
- Access management UI: http://localhost:15672

### Rate limit errors
- Wait 1 minute or increase limit in `.env`
- Use different IP or clear Redis: `redis-cli FLUSHALL`

### Session expired errors
- Token expires after 1 hour
- Login again to get new token
- Old sessions are invalidated when logging in from new device
