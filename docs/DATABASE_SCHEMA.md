# Database Schema Design

## Overview
The database has been normalized into separate collections to follow database best practices and improve data integrity, scalability, and maintainability.

## Schema Breakdown

### 1. User Management

#### User Collection
Primary user information for authentication and profile.

```typescript
{
  _id: ObjectId,
  email: string (unique, required),
  password: string (hashed, required),
  role: 'customer' | 'admin' (required),
  lastLoginAt: Date (optional),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

### 2. Product Management

#### Book Collection
All book-related information.

```typescript
{
  _id: ObjectId,
  title: string (required),
  author: string (required),
  description: string (optional),
  price: number (required),
  stock: number (required, default: 0),
  isActive: boolean (default: true),
  totalSold: number (default: 0),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

### 3. Shopping Cart (Normalized)

#### Cart Collection
Main cart information per user.

```typescript
{
  _id: ObjectId,
  userId: ObjectId -> User (required, unique),
  totalAmount: number (default: 0),
  itemCount: number (default: 0),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

#### CartItem Collection
Individual items in each cart.

```typescript
{
  _id: ObjectId,
  cartId: ObjectId -> Cart (required),
  bookId: ObjectId -> Book (required),
  quantity: number (required),
  price: number (required, snapshot from Book),
  subtotal: number (required, calculated),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

**Relationship:**
- One Cart has many CartItems
- Each CartItem belongs to one Cart and references one Book

### 4. Transactions (Normalized)

#### Transaction Collection
Main transaction/order information.

```typescript
{
  _id: ObjectId,
  userId: ObjectId -> User (required),
  totalAmount: number (required),
  itemCount: number (default: 0),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

#### TransactionItem Collection
Individual items purchased in each transaction.

```typescript
{
  _id: ObjectId,
  transactionId: ObjectId -> Transaction (required),
  bookId: ObjectId -> Book (required),
  title: string (required, snapshot),
  quantity: number (required),
  price: number (required, snapshot),
  subtotal: number (required, calculated),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

#### TransactionPayment Collection
Payment information for each transaction.

```typescript
{
  _id: ObjectId,
  transactionId: ObjectId -> Transaction (required, unique),
  status: 'pending' | 'success' | 'failed' (required),
  paymentDate: Date (optional),
  paymentMethod: string (optional),
  paymentReference: string (optional),
  notes: string (optional),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

**Relationship:**
- One Transaction has many TransactionItems
- One Transaction has one TransactionPayment
- Each TransactionItem belongs to one Transaction and references one Book

### 5. Error Logging

#### ErrorLog Collection
System error tracking for audit and debugging.

```typescript
{
  _id: ObjectId,
  endpoint: string (required),
  method: string (required),
  statusCode: number (required),
  errorMessage: string (required),
  errorStack: object (optional),
  requestBody: object (optional),
  requestQuery: object (optional),
  userId: string (optional),
  ipAddress: string (optional),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

## Database Relationships

```
User (1) ─────< (many) Cart
             │
             └──< (many) Transaction

Cart (1) ─────< (many) CartItem
                        │
                        └──> (1) Book

Transaction (1) ─────< (many) TransactionItem
              │                 │
              │                 └──> (1) Book
              │
              └──── (1) TransactionPayment
```

## Benefits of Normalization

### 1. Data Integrity
- No duplicate data in embedded documents
- Easier to maintain consistency
- Better referential integrity

### 2. Flexibility
- Can query items independently
- Easier to add new fields to specific entities
- Better support for complex queries

### 3. Performance
- Smaller document sizes
- More efficient updates (no need to update entire embedded array)
- Better indexing opportunities

### 4. Scalability
- Easier to partition data across shards
- Better for high-volume transactions
- More efficient memory usage

## Indexes

### Recommended Indexes

```javascript
// User
db.users.createIndex({ email: 1 }, { unique: true });

// Cart
db.carts.createIndex({ userId: 1 }, { unique: true });

// CartItem
db.cartitems.createIndex({ cartId: 1 });
db.cartitems.createIndex({ bookId: 1 });
db.cartitems.createIndex({ cartId: 1, bookId: 1 }, { unique: true });

// Transaction
db.transactions.createIndex({ userId: 1 });
db.transactions.createIndex({ createdAt: -1 });

// TransactionItem
db.transactionitems.createIndex({ transactionId: 1 });
db.transactionitems.createIndex({ bookId: 1 });

// TransactionPayment
db.transactionpayments.createIndex({ transactionId: 1 }, { unique: true });
db.transactionpayments.createIndex({ status: 1 });

// Book
db.books.createIndex({ isActive: 1, stock: 1 });

// ErrorLog
db.errorlogs.createIndex({ createdAt: -1 });
db.errorlogs.createIndex({ statusCode: 1 });
```

## Data Flow Examples

### 1. Checkout Process

```
1. Get Cart and CartItems for user
2. Validate stock availability
3. Create Transaction
4. Create TransactionItems (copy from CartItems)
5. Create TransactionPayment (status: pending)
6. Update Book stock
7. Delete CartItems
8. Update Cart totals to zero
9. Publish payment message to RabbitMQ
```

### 2. Payment Callback

```
1. Receive payment webhook
2. Find TransactionPayment by transactionId
3. Update payment status and date
4. Return confirmation
```

### 3. Get Transaction Details

```
1. Find Transaction by ID
2. Find all TransactionItems for this transaction
3. Find TransactionPayment for this transaction
4. Populate user and book details
5. Return combined result
```

## Migration Notes

### From Old Schema to New Schema

If migrating from embedded documents:

```javascript
// Example migration script for Cart
db.old_carts.find().forEach(cart => {
  // Create new cart
  const newCart = db.carts.insertOne({
    userId: cart.userId,
    totalAmount: cart.totalAmount,
    itemCount: cart.items.length,
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt
  });
  
  // Create cart items
  cart.items.forEach(item => {
    db.cartitems.insertOne({
      cartId: newCart.insertedId,
      bookId: item.bookId,
      quantity: item.quantity,
      price: item.price,
      subtotal: item.price * item.quantity,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt
    });
  });
});
```

## Query Examples

### Get Cart with Items
```typescript
const cart = await cartModel.findOne({ userId });
const items = await cartItemModel.find({ cartId: cart._id }).populate('bookId');
```

### Get Transaction with Details
```typescript
const transaction = await transactionModel.findById(id).populate('userId');
const items = await transactionItemModel.find({ transactionId: id });
const payment = await transactionPaymentModel.findOne({ transactionId: id });
```

### Get User's Order History
```typescript
const transactions = await transactionModel.find({ userId });
const transactionsWithDetails = await Promise.all(
  transactions.map(async (t) => ({
    ...t.toObject(),
    items: await transactionItemModel.find({ transactionId: t._id }),
    payment: await transactionPaymentModel.findOne({ transactionId: t._id })
  }))
);
```

## Best Practices

1. **Always use transactions** for operations that modify multiple collections
2. **Snapshot prices** in CartItem and TransactionItem to preserve historical accuracy
3. **Index foreign keys** for better join performance
4. **Use projection** to limit returned fields when querying large datasets
5. **Implement soft deletes** instead of hard deletes for audit trails
6. **Regular cleanup** of abandoned carts (created > 30 days ago with no activity)

## Performance Considerations

1. **Avoid N+1 queries**: Batch fetch related documents
2. **Use aggregation pipeline** for complex reports
3. **Implement caching** for frequently accessed data (e.g., active books)
4. **Monitor query performance** and add indexes as needed
5. **Consider read replicas** for reporting queries
