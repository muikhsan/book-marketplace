# Book Marketplace

REST API for an online bookstore built with NestJS and TypeScript. Implements cart management, order processing, inventory tracking, and uses distributed locks to handle race conditions in stock updates.

## Features

- **JWT Authentication** - Secure user authentication with role-based access control (RBAC)
- **Shopping Cart** - Normalized schema design with real-time updates
- **Order Processing** - Asynchronous payment processing with RabbitMQ
- **Sales Analytics** - Track inventory, sales, and user activity
- **Race Condition Handling** - Redis-based distributed locking for stock management
- **Rate Limiting** - Built-in throttling to prevent API abuse
- **Error Logging** - Comprehensive error tracking and logging
- **Session Management** - Redis-based session storage for performance

## Tech Stack

- **Framework**: [NestJS](https://nestjs.com/) 11.x with TypeScript
- **Database**: [MongoDB](https://www.mongodb.com/) 8.x with Mongoose ODM
- **Cache & Sessions**: [Redis](https://redis.io/) 5.x with ioredis
- **Message Queue**: [RabbitMQ](https://www.rabbitmq.com/) with AMQP
- **Authentication**: JWT with Passport
- **Validation**: class-validator & class-transformer
- **Testing**: Jest & Supertest

## Prerequisites

### Option 1: Docker (Recommended)
- **Docker** (v20.10 or higher)
- **Docker Compose** (v2.0 or higher)

### Option 2: Manual Setup
- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **MongoDB** (v5 or higher)
- **Redis** (v6 or higher)
- **RabbitMQ** (v3.8 or higher)

## Getting Started

### Docker Setup (Recommended)

#### 1. Clone the Repository

```bash
git clone https://github.com/muikhsan/book-marketplace.git
cd book-marketplace
```

#### 2. Start All Services

```bash
docker-compose up -d
```

This starts all required services:
- NestJS Application (http://localhost:3000)
- MongoDB (port 27017)
- Redis (port 6379)
- RabbitMQ (AMQP: 5672, Management UI: http://localhost:15672)

#### 3. Seed the Database

```bash
docker-compose exec app npm run seed
```

#### 4. View Logs

```bash
docker-compose logs -f app
```

API available at http://localhost:3000

---

### Manual Setup

#### 1. Clone the Repository

```bash
git clone https://github.com/muikhsan/book-marketplace.git
cd book-marketplace
```

#### 2. Install Dependencies

```bash
npm install
```

#### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` file with your configuration:

```env
# Application
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/book-marketplace

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRATION=1h

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# RabbitMQ
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_QUEUE_PAYMENT=payment_queue

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10
```

#### 4. Start Required Services

##### MongoDB
```bash
mongod --dbpath /path/to/data
```

##### Redis
```bash
redis-server
```

##### RabbitMQ
```bash
rabbitmq-server
```

#### 5. Build the Project

```bash
npm run build
```

#### 6. Seed the Database

Populate the database with test users and books:

```bash
npm run seed
```

#### 7. Start the Application

Development mode:
```bash
npm run start:dev
```

Production mode:
```bash
npm run start:prod
```

The API will be available at `http://localhost:3000`

## Test Accounts

After running the seed script, use these credentials:

| Role     | Email                    | Password     |
|----------|--------------------------|--------------|
| Admin    | admin@bookstore.com      | admin123     |
| Customer | customer@bookstore.com   | customer123  |

## API Documentation

### Authentication

#### Register
```bash
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "role": "customer"
}
```

#### Login
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Books

#### Get All Books in Stock
```bash
GET /books/in-stock
Authorization: Bearer <token>
```

#### Get Book by ID
```bash
GET /books/:bookId
Authorization: Bearer <token>
```

#### Create Book (Admin Only)
```bash
POST /books
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Book Title",
  "author": "Author Name",
  "description": "Book description",
  "price": 29.99,
  "stock": 100
}
```

#### Update Book (Admin Only)
```bash
PUT /books/:bookId
Authorization: Bearer <token>
Content-Type: application/json

{
  "price": 24.99,
  "stock": 150
}
```

### Shopping Cart

#### Get Cart
```bash
GET /cart
Authorization: Bearer <token>
```

#### Add to Cart
```bash
POST /cart/add
Authorization: Bearer <token>
Content-Type: application/json

{
  "bookId": "507f1f77bcf86cd799439011",
  "quantity": 2
}
```

#### Remove from Cart
```bash
DELETE /cart/remove
Authorization: Bearer <token>
Content-Type: application/json

{
  "bookId": "507f1f77bcf86cd799439011"
}
```

#### Clear Cart
```bash
DELETE /cart/clear
Authorization: Bearer <token>
```

### Transactions

#### Checkout
```bash
POST /transactions/checkout
Authorization: Bearer <token>
Content-Type: application/json

{
  "paymentMethod": "credit_card",
  "paymentDetails": {
    "cardNumber": "4111111111111111",
    "expiryDate": "12/25",
    "cvv": "123"
  }
}
```

#### Get User Transactions
```bash
GET /transactions
Authorization: Bearer <token>
```

#### Get Transaction by ID
```bash
GET /transactions/:transactionId
Authorization: Bearer <token>
```

#### Get Sales Report (Admin Only)
```bash
GET /transactions/sales/report
Authorization: Bearer <token>
```

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for complete API reference.

## Database Schema

Normalized database design with the following collections:

- **Users** - User authentication and profiles
- **Books** - Product catalog
- **Carts** - Shopping cart headers
- **CartItems** - Individual cart items
- **Transactions** - Order headers
- **TransactionItems** - Individual order items
- **TransactionPayments** - Payment records
- **ErrorLogs** - Application error tracking

See [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) for schema details.

## Testing

### Unit Tests
```bash
npm run test
```

### E2E Tests
```bash
npm run test:e2e
```

### Test Coverage
```bash
npm run test:cov
```

### Watch Mode
```bash
npm run test:watch
```

## Development

### Available Scripts

| Script          | Description                              |
|-----------------|------------------------------------------|
| `start`         | Start the application                    |
| `start:dev`     | Start in development mode with watch     |
| `start:debug`   | Start in debug mode                      |
| `start:prod`    | Start in production mode                 |
| `build`         | Build the project                        |
| `seed`          | Seed the database with test data         |
| `format`        | Format code with Prettier                |
| `lint`          | Lint and fix code with ESLint            |
| `test`          | Run unit tests                           |
| `test:watch`    | Run tests in watch mode                  |
| `test:cov`      | Generate test coverage report            |
| `test:e2e`      | Run end-to-end tests                     |

### Project Structure

```
book-marketplace/
├── src/
│   ├── auth/              # Authentication module
│   ├── books/             # Books management
│   ├── cart/              # Shopping cart
│   ├── transactions/      # Order processing
│   ├── rabbitmq/          # Message queue service
│   ├── redis/             # Redis cache service
│   ├── error-log/         # Error logging
│   ├── dto/               # Data transfer objects
│   ├── schemas/           # MongoDB schemas
│   ├── filters/           # Exception filters
│   ├── main.ts            # Application entry point
│   └── seed.ts            # Database seeder
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_SCHEMA.md
│   └── postman/           # Postman collection
├── test/                  # E2E tests
└── package.json
```

## Security

- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Secure token-based authentication
- **Role-Based Access Control**: Admin and customer roles
- **Rate Limiting**: Prevents API abuse
- **Input Validation**: class-validator for DTO validation
- **CORS**: Configurable cross-origin resource sharing

## Error Handling

Includes:
- Global exception filters
- Structured error responses
- MongoDB error logging
- Custom error messages

## Postman Collection

A Postman collection is available for testing:

1. Import `docs/postman/postman_collection.json`
2. Import `docs/postman/postman_environment.json`
3. Update environment variables as needed

## Performance Optimizations

- Redis caching for session management
- MongoDB indexing for fast queries
- Asynchronous payment processing with RabbitMQ
- Distributed locking to prevent race conditions
- Connection pooling for database connections

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Author

**muikhsan** - [GitHub](https://github.com/muikhsan)
