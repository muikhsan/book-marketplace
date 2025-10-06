import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cart } from '../schemas/cart.schema';
import { CartItem } from '../schemas/cart-item.schema';
import { Book } from '../schemas/book.schema';
import { AddToCartDto, RemoveFromCartDto } from '../dto/cart.dto';

@Injectable()
export class CartService {
  constructor(
    @InjectModel(Cart.name) private cartModel: Model<Cart>,
    @InjectModel(CartItem.name) private cartItemModel: Model<CartItem>,
    @InjectModel(Book.name) private bookModel: Model<Book>,
  ) {}

  async getCart(userId: string) {
    let cart = await this.cartModel.findOne({ userId });

    if (!cart) {
      cart = new this.cartModel({
        userId,
        totalAmount: 0,
        itemCount: 0,
      });
      await cart.save();
    }

    const items = await this.cartItemModel
      .find({ cartId: cart._id })
      .populate('bookId');

    return {
      ...cart.toObject(),
      items,
    };
  }

  async addToCart(userId: string, addToCartDto: AddToCartDto) {
    const book = await this.bookModel.findById(addToCartDto.bookId);

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    if (!book.isActive) {
      throw new BadRequestException('Book is not available');
    }

    if (book.stock < addToCartDto.quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    let cart = await this.cartModel.findOne({ userId });

    if (!cart) {
      cart = new this.cartModel({
        userId,
        totalAmount: 0,
        itemCount: 0,
      });
      await cart.save();
    }

    // Check if book already in cart
    const existingItem = await this.cartItemModel.findOne({
      cartId: cart._id,
      bookId: addToCartDto.bookId,
    });

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + addToCartDto.quantity;
      
      if (book.stock < newQuantity) {
        throw new BadRequestException('Insufficient stock for requested quantity');
      }

      existingItem.quantity = newQuantity;
      existingItem.subtotal = existingItem.price * newQuantity;
      await existingItem.save();
    } else {
      // Add new item
      const newItem = new this.cartItemModel({
        cartId: cart._id,
        bookId: book._id,
        quantity: addToCartDto.quantity,
        price: book.price,
        subtotal: book.price * addToCartDto.quantity,
      });
      await newItem.save();
    }

    // Recalculate cart totals
    await this.updateCartTotals(cart._id);

    const items = await this.cartItemModel
      .find({ cartId: cart._id })
      .populate('bookId');

    const updatedCart = await this.cartModel.findById(cart._id);

    return {
      message: 'Item added to cart',
      cart: {
        ...updatedCart.toObject(),
        items,
      },
    };
  }

  async removeFromCart(userId: string, removeFromCartDto: RemoveFromCartDto) {
    const cart = await this.cartModel.findOne({ userId });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const deletedItem = await this.cartItemModel.findOneAndDelete({
      cartId: cart._id,
      bookId: removeFromCartDto.bookId,
    });

    if (!deletedItem) {
      throw new NotFoundException('Item not found in cart');
    }

    // Recalculate cart totals
    await this.updateCartTotals(cart._id);

    const items = await this.cartItemModel
      .find({ cartId: cart._id })
      .populate('bookId');

    const updatedCart = await this.cartModel.findById(cart._id);

    return {
      message: 'Item removed from cart',
      cart: {
        ...updatedCart.toObject(),
        items,
      },
    };
  }

  async clearCart(userId: string) {
    const cart = await this.cartModel.findOne({ userId });

    if (cart) {
      await this.cartItemModel.deleteMany({ cartId: cart._id });
      cart.totalAmount = 0;
      cart.itemCount = 0;
      await cart.save();
    }
  }

  private async updateCartTotals(cartId: any) {
    const items = await this.cartItemModel.find({ cartId });
    
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    await this.cartModel.findByIdAndUpdate(cartId, {
      totalAmount,
      itemCount,
    });
  }

  async getCartItems(cartId: any) {
    return this.cartItemModel.find({ cartId }).populate('bookId');
  }
}
