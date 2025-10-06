import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Transaction extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  totalAmount: number;

  @Prop({ default: 0 })
  itemCount: number;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
