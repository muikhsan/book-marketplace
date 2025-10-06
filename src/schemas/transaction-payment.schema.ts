import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export enum PaymentStatus {
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
}

@Schema({ timestamps: true })
export class TransactionPayment extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Transaction', required: true, unique: true })
  transactionId: Types.ObjectId;

  @Prop({ required: true, enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Prop()
  paymentDate?: Date;

  @Prop()
  paymentMethod?: string;

  @Prop()
  paymentReference?: string;

  @Prop()
  notes?: string;
}

export const TransactionPaymentSchema = SchemaFactory.createForClass(TransactionPayment);
