import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getModelToken } from '@nestjs/mongoose';
import { User, UserRole } from './schemas/user.schema';
import { Book } from './schemas/book.schema';
import * as bcrypt from 'bcrypt';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userModel = app.get(getModelToken(User.name));
  const bookModel = app.get(getModelToken(Book.name));

  console.log('🌱 Seeding database...');

  // Create admin user
  const adminExists = await userModel.findOne({ email: 'admin@bookstore.com' });
  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await userModel.create({
      email: 'admin@bookstore.com',
      password: hashedPassword,
      role: UserRole.ADMIN,
    });
    console.log('✅ Admin user created: admin@bookstore.com / admin123');
  } else {
    console.log('ℹ️  Admin user already exists');
  }

  // Create customer user
  const customerExists = await userModel.findOne({ email: 'customer@bookstore.com' });
  if (!customerExists) {
    const hashedPassword = await bcrypt.hash('customer123', 10);
    await userModel.create({
      email: 'customer@bookstore.com',
      password: hashedPassword,
      role: UserRole.CUSTOMER,
    });
    console.log('✅ Customer user created: customer@bookstore.com / customer123');
  } else {
    console.log('ℹ️  Customer user already exists');
  }

  // Create sample books
  const bookCount = await bookModel.countDocuments();
  if (bookCount === 0) {
    await bookModel.insertMany([
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        description: 'A classic American novel set in the Jazz Age',
        price: 15.99,
        stock: 50,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        description: 'A gripping tale of racial injustice and childhood innocence',
        price: 14.99,
        stock: 40,
        isActive: true,
        totalSold: 0,
      },
      {
        title: '1984',
        author: 'George Orwell',
        description: 'A dystopian social science fiction novel',
        price: 13.99,
        stock: 60,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        description: 'A romantic novel of manners',
        price: 12.99,
        stock: 35,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        description: 'A story about teenage rebellion and alienation',
        price: 14.49,
        stock: 45,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'Harry Potter and the Philosopher\'s Stone',
        author: 'J.K. Rowling',
        description: 'The first book in the Harry Potter series',
        price: 19.99,
        stock: 100,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        description: 'A fantasy novel about a hobbit\'s unexpected adventure',
        price: 16.99,
        stock: 55,
        isActive: true,
        totalSold: 0,
      },
      {
        title: 'The Lord of the Rings',
        author: 'J.R.R. Tolkien',
        description: 'An epic high fantasy trilogy',
        price: 29.99,
        stock: 30,
        isActive: true,
        totalSold: 0,
      },
    ]);
    console.log('✅ Sample books created');
  } else {
    console.log('ℹ️  Books already exist in database');
  }

  console.log('🎉 Seeding completed!');
  await app.close();
}

seed()
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });
