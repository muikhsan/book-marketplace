import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { CreateBookDto, UpdateBookDto, UpdateStockDto } from '../dto/book.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../schemas/user.schema';

@Controller('books')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createBookDto: CreateBookDto) {
    return this.booksService.create(createBookDto);
  }

  @Get()
  findAll() {
    // This will be handled differently based on role in service if needed
    return this.booksService.findAll(false);
  }

  @Get('in-stock')
  @Roles(UserRole.CUSTOMER)
  findInStock() {
    return this.booksService.findAll(true);
  }

  @Get('sales-report')
  @Roles(UserRole.ADMIN)
  getSalesReport() {
    return this.booksService.getSalesReport();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.booksService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateBookDto: UpdateBookDto) {
    return this.booksService.update(id, updateBookDto);
  }

  @Patch(':id/stock')
  @Roles(UserRole.ADMIN)
  updateStock(@Param('id') id: string, @Body() updateStockDto: UpdateStockDto) {
    return this.booksService.updateStock(id, updateStockDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.booksService.delete(id);
  }
}
