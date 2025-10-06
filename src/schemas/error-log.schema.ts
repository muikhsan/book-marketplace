import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class ErrorLog extends Document {
  @Prop({ required: true })
  endpoint: string;

  @Prop({ required: true })
  method: string;

  @Prop({ required: true })
  statusCode: number;

  @Prop({ required: true })
  errorMessage: string;

  @Prop({ type: Object })
  errorStack?: any;

  @Prop({ type: Object })
  requestBody?: any;

  @Prop({ type: Object })
  requestQuery?: any;

  @Prop()
  userId?: string;

  @Prop()
  ipAddress?: string;
}

export const ErrorLogSchema = SchemaFactory.createForClass(ErrorLog);
