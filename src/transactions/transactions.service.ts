import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Transaction } from '../schemas/transaction.schema';
import { TransactionItem } from '../schemas/transaction-item.schema';
import { TransactionPayment, PaymentStatus } from '../schemas/transaction-payment.schema';
import { Cart } from '../schemas/cart.schema';
import { CartItem } from '../schemas/cart-item.schema';
import { Book } from '../schemas/book.schema';
import { BooksService } from '../books/books.service';
import { CartService } from '../cart/cart.service';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { ConfigService } from '@nestjs/config';
import { PaymentCallbackDto } from '../dto/payment.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(TransactionItem.name) private transactionItemModel: Model<TransactionItem>,
    @InjectModel(TransactionPayment.name) private transactionPaymentModel: Model<TransactionPayment>,
    @InjectModel(Cart.name) private cartModel: Model<Cart>,
    @InjectModel(CartItem.name) private cartItemModel: Model<CartItem>,
    @InjectModel(Book.name) private bookModel: Model<Book>,
    private booksService: BooksService,
    private cartService: CartService,
    private rabbitMQService: RabbitMQService,
    private configService: ConfigService,
    private redisService: RedisService,
  ) {}

  async checkout(userId: string) {
    const cart = await this.cartModel.findOne({ userId });

    if (!cart) {
      throw new BadRequestException('Cart not found');
    }

    const cartItems = await this.cartItemModel.find({ cartId: cart._id }).populate('bookId');

    if (cartItems.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // Use Redis lock to prevent race condition during checkout
    const lockKey = `lock:checkout:${userId}`;
    const lockValue = Date.now().toString();
    
    const lockAcquired = await this.redisService.get(lockKey);
    
    if (lockAcquired) {
      throw new BadRequestException('Another checkout is in progress. Please wait.');
    }

    try {
      await this.redisService.set(lockKey, lockValue, 10);

      // Validate stock availability
      for (const item of cartItems) {
        const book = await this.bookModel.findById(item.bookId);
        
        if (!book || !book.isActive) {
          throw new BadRequestException(`Book ${item.bookId} is not available`);
        }

        if (book.stock < item.quantity) {
          throw new BadRequestException(`Insufficient stock for ${(book as any).title}`);
        }
      }

      // Create transaction
      const transaction = new this.transactionModel({
        userId,
        totalAmount: cart.totalAmount,
        itemCount: cart.itemCount,
      });

      await transaction.save();

      // Create transaction items
      for (const item of cartItems) {
        const book = item.bookId as any;
        const transactionItem = new this.transactionItemModel({
          transactionId: transaction._id,
          bookId: item.bookId,
          title: book.title,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal,
        });
        await transactionItem.save();
      }

      // Create transaction payment
      const payment = new this.transactionPaymentModel({
        transactionId: transaction._id,
        status: PaymentStatus.PENDING,
      });
      await payment.save();

      // Decrement stock for each book
      for (const item of cartItems) {
        await this.booksService.decrementStock(
          (item.bookId as any)._id.toString(),
          item.quantity,
        );
      }

      // Clear cart
      await this.cartService.clearCart(userId);

      // Publish to payment queue
      const paymentQueue = this.configService.get<string>('RABBITMQ_QUEUE_PAYMENT') || 'payment_queue';
      await this.rabbitMQService.publishToQueue(paymentQueue, {
        transactionId: (transaction._id as any).toString(),
        userId,
        amount: transaction.totalAmount,
        timestamp: new Date(),
      });

      const items = await this.transactionItemModel.find({ transactionId: transaction._id });

      return {
        message: 'Checkout successful',
        transaction: {
          id: transaction._id,
          totalAmount: transaction.totalAmount,
          itemCount: transaction.itemCount,
          paymentStatus: payment.status,
          items,
        },
      };
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  async paymentCallback(paymentCallbackDto: PaymentCallbackDto) {
    const transaction = await this.transactionModel.findById(
      paymentCallbackDto.transactionId,
    );

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const payment = await this.transactionPaymentModel.findOne({
      transactionId: paymentCallbackDto.transactionId,
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    payment.status = paymentCallbackDto.status;
    
    if (paymentCallbackDto.status === PaymentStatus.SUCCESS) {
      payment.paymentDate = new Date();
    }

    if (paymentCallbackDto.notes) {
      payment.notes = paymentCallbackDto.notes;
    }

    await payment.save();

    return {
      message: 'Payment status updated',
      transaction: {
        ...transaction.toObject(),
        payment,
      },
    };
  }

  async getAllTransactions() {
    const transactions = await this.transactionModel
      .find()
      .populate('userId', 'email')
      .sort({ createdAt: -1 });

    // Populate items and payment for each transaction
    const transactionsWithDetails = await Promise.all(
      transactions.map(async (transaction) => {
        const items = await this.transactionItemModel.find({ transactionId: transaction._id });
        const payment = await this.transactionPaymentModel.findOne({ transactionId: transaction._id });
        
        return {
          ...transaction.toObject(),
          items,
          payment,
        };
      }),
    );

    return transactionsWithDetails;
  }

  async getUserTransactions(userId: string) {
    const transactions = await this.transactionModel
      .find({ userId })
      .sort({ createdAt: -1 });

    // Populate items and payment for each transaction
    const transactionsWithDetails = await Promise.all(
      transactions.map(async (transaction) => {
        const items = await this.transactionItemModel.find({ transactionId: transaction._id });
        const payment = await this.transactionPaymentModel.findOne({ transactionId: transaction._id });
        
        return {
          ...transaction.toObject(),
          items,
          payment,
        };
      }),
    );

    return transactionsWithDetails;
  }

  async getTransactionById(id: string) {
    const transaction = await this.transactionModel
      .findById(id)
      .populate('userId', 'email');

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const items = await this.transactionItemModel.find({ transactionId: transaction._id });
    const payment = await this.transactionPaymentModel.findOne({ transactionId: transaction._id });

    return {
      ...transaction.toObject(),
      items,
      payment,
    };
  }
}
