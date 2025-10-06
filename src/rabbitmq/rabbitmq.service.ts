import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqp-connection-manager';
import { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private connection: amqp.AmqpConnectionManager;
  private channelWrapper: ChannelWrapper;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const rabbitMQUrl = this.configService.get<string>('RABBITMQ_URL') || 'amqp://localhost:5672';
    
    this.connection = amqp.connect([rabbitMQUrl]);
    
    this.channelWrapper = this.connection.createChannel({
      json: true,
      setup: async (channel: ConfirmChannel) => {
        const queue = this.configService.get<string>('RABBITMQ_QUEUE_PAYMENT') || 'payment_queue';
        await channel.assertQueue(queue, { durable: true });
      },
    });

    this.connection.on('connect', () => {
      console.log('Connected to RabbitMQ');
    });

    this.connection.on('disconnect', (err) => {
      console.error('Disconnected from RabbitMQ', err);
    });
  }

  async publishToQueue(queue: string, message: any): Promise<void> {
    try {
      await this.channelWrapper.sendToQueue(queue, message, {
        persistent: true,
      });
    } catch (error) {
      console.error('Error publishing to queue:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.channelWrapper.close();
    await this.connection.close();
  }
}
