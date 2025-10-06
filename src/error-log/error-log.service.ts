import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ErrorLog } from '../schemas/error-log.schema';

@Injectable()
export class ErrorLogService {
  constructor(
    @InjectModel(ErrorLog.name) private errorLogModel: Model<ErrorLog>,
  ) {}

  async logError(errorData: {
    endpoint: string;
    method: string;
    statusCode: number;
    errorMessage: string;
    errorStack?: any;
    requestBody?: any;
    requestQuery?: any;
    userId?: string;
    ipAddress?: string;
  }) {
    const errorLog = new this.errorLogModel(errorData);
    await errorLog.save();
  }

  async getErrorLogs(limit = 100) {
    return this.errorLogModel
      .find()
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}
