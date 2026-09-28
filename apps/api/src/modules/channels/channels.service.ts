import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel } from '../../database/entities/index.js';

@Injectable()
export class ChannelsService implements OnModuleInit {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async onModuleInit() {
    const count = await this.channelRepo.count();
    if (count === 0) {
      const defaultChannels = [
        { name: '一般實體消費', icon: 'storefront', isCustom: false },
        { name: '超商便利商店', icon: 'local_convenience_store', isCustom: false },
        { name: '外送平台 (UberEats/Foodpanda)', icon: 'delivery_dining', isCustom: false },
        { name: '大型網購 (蝦皮/momo/PChome)', icon: 'shopping_cart', isCustom: false },
        { name: '餐廳餐飲', icon: 'restaurant', isCustom: false },
        { name: '交通出行 (高鐵/捷運/計程車)', icon: 'directions_subway', isCustom: false },
      ];
      for (const item of defaultChannels) {
        await this.channelRepo.save(this.channelRepo.create(item));
      }
    }
  }

  async findAll(): Promise<Channel[]> {
    return this.channelRepo.find({ order: { isCustom: 'ASC', name: 'ASC' } });
  }

  async createChannel(name: string, icon?: string): Promise<Channel> {
    const channel = this.channelRepo.create({
      name,
      icon: icon || 'tag',
      isCustom: true,
    });
    return this.channelRepo.save(channel);
  }
}
