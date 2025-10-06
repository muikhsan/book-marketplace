import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { PaymentCallbackDto } from '../dto/payment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserRole } from '../schemas/user.schema';

@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('checkout')
  @Roles(UserRole.CUSTOMER)
  checkout(@CurrentUser() user: any) {
    return this.transactionsService.checkout(user.userId);
  }

  @Post('payment-callback')
  paymentCallback(@Body() paymentCallbackDto: PaymentCallbackDto) {
    return this.transactionsService.paymentCallback(paymentCallbackDto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  getAllTransactions() {
    return this.transactionsService.getAllTransactions();
  }

  @Get('my-transactions')
  @Roles(UserRole.CUSTOMER)
  getUserTransactions(@CurrentUser() user: any) {
    return this.transactionsService.getUserTransactions(user.userId);
  }

  @Get(':id')
  getTransactionById(@Param('id') id: string) {
    return this.transactionsService.getTransactionById(id);
  }
}
