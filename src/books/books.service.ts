import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Book } from '../schemas/book.schema';
import { CreateBookDto, UpdateBookDto, UpdateStockDto } from '../dto/book.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class BooksService {
  constructor(
    @InjectModel(Book.name) private bookModel: Model<Book>,
    private redisService: RedisService,
  ) {}

  async create(createBookDto: CreateBookDto) {
    const book = new this.bookModel(createBookDto);
    await book.save();

    return {
      message: 'Book created successfully',
      book,
    };
  }

  async findAll(onlyInStock = false) {
    const query = onlyInStock ? { stock: { $gt: 0 }, isActive: true } : { isActive: true };
    const books = await this.bookModel.find(query);
    return books;
  }

  async findOne(id: string) {
    const book = await this.bookModel.findById(id);

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    return book;
  }

  async update(id: string, updateBookDto: UpdateBookDto) {
    const book = await this.bookModel.findByIdAndUpdate(id, updateBookDto, {
      new: true,
    });

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    return {
      message: 'Book updated successfully',
      book,
    };
  }

  async updateStock(id: string, updateStockDto: UpdateStockDto) {
    const book = await this.bookModel.findById(id);

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    // Use Redis lock to prevent race condition
    const lockKey = `lock:book:${id}`;
    const lockValue = Date.now().toString();
    
    // Try to acquire lock
    const lockAcquired = await this.redisService.get(lockKey);
    
    if (lockAcquired) {
      throw new BadRequestException('Book is being updated by another process. Please try again.');
    }

    try {
      // Set lock with 5 second expiration
      await this.redisService.set(lockKey, lockValue, 5);

      book.stock += updateStockDto.quantity;

      if (book.stock < 0) {
        throw new BadRequestException('Stock cannot be negative');
      }

      await book.save();

      return {
        message: 'Stock updated successfully',
        book,
      };
    } finally {
      // Release lock
      await this.redisService.del(lockKey);
    }
  }

  async delete(id: string) {
    const book = await this.bookModel.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true },
    );

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    return {
      message: 'Book deleted successfully',
    };
  }

  async getSalesReport() {
    const books = await this.bookModel.find({ isActive: true });

    const report = books.map((book) => ({
      bookId: book._id,
      title: book.title,
      author: book.author,
      price: book.price,
      totalSold: book.totalSold,
      stockRemaining: book.stock,
      totalRevenue: book.totalSold * book.price,
    }));

    const totalRevenue = report.reduce((sum, item) => sum + item.totalRevenue, 0);
    const totalBooksSold = report.reduce((sum, item) => sum + item.totalSold, 0);

    return {
      books: report,
      summary: {
        totalRevenue,
        totalBooksSold,
        totalBooksInCatalog: books.length,
      },
    };
  }

  // Internal method for checkout process
  async decrementStock(bookId: string, quantity: number): Promise<void> {
    const lockKey = `lock:book:${bookId}`;
    const lockValue = Date.now().toString();

    // Try to acquire lock
    const lockAcquired = await this.redisService.get(lockKey);
    
    if (lockAcquired) {
      throw new BadRequestException('Book is being processed. Please try again.');
    }

    try {
      await this.redisService.set(lockKey, lockValue, 5);

      const book = await this.bookModel.findById(bookId);

      if (!book) {
        throw new NotFoundException('Book not found');
      }

      if (book.stock < quantity) {
        throw new BadRequestException(`Insufficient stock for ${book.title}`);
      }

      book.stock -= quantity;
      book.totalSold += quantity;
      await book.save();
    } finally {
      await this.redisService.del(lockKey);
    }
  }
}
