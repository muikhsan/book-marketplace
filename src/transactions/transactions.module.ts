import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { Transaction, TransactionSchema } from '../schemas/transaction.schema';
import { TransactionItem, TransactionItemSchema } from '../schemas/transaction-item.schema';
import { TransactionPayment, TransactionPaymentSchema } from '../schemas/transaction-payment.schema';
import { Cart, CartSchema } from '../schemas/cart.schema';
import { CartItem, CartItemSchema } from '../schemas/cart-item.schema';
import { Book, BookSchema } from '../schemas/book.schema';
import { BooksModule } from '../books/books.module';
import { CartModule } from '../cart/cart.module';
import { RabbitMQModule } from '../rabbitmq/rabbitmq.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: TransactionItem.name, schema: TransactionItemSchema },
      { name: TransactionPayment.name, schema: TransactionPaymentSchema },
      { name: Cart.name, schema: CartSchema },
      { name: CartItem.name, schema: CartItemSchema },
      { name: Book.name, schema: BookSchema },
    ]),
    BooksModule,
    CartModule,
    RabbitMQModule,
    RedisModule,
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
