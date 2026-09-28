import { Controller, Get, Post, Body } from '@nestjs/common';
import { ChannelsService } from './channels.service.js';

@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Get()
  async getChannels() {
    return this.channelsService.findAll();
  }

  @Post()
  async createChannel(@Body() body: { name: string; icon?: string }) {
    return this.channelsService.createChannel(body.name, body.icon);
  }
}
