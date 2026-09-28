import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel } from '../../database/entities/index.js';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async findAll(): Promise<Channel[]> {
    return this.channelRepo.find({ order: { isSystem: 'DESC', name: 'ASC' } });
  }

  async createChannel(name: string, icon?: string): Promise<Channel> {
    const code = `custom-${Date.now()}`;
    const channel = this.channelRepo.create({
      code,
      name,
      icon: icon || 'tag',
      isSystem: false,
    });
    return this.channelRepo.save(channel);
  }
}
