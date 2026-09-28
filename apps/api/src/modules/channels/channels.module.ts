import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Channel,
  CashbackRule,
  Transaction,
  ChannelCategory,
} from '../../database/entities/index.js';
import { ChannelsService } from './channels.service.js';
import { ChannelsController } from './channels.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      CashbackRule,
      Transaction,
      ChannelCategory,
    ]),
  ],
  controllers: [ChannelsController],
  providers: [ChannelsService],
  exports: [ChannelsService],
})
export class ChannelsModule {}
