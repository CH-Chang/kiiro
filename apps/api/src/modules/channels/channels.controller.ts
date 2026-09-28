import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
} from '@nestjs/common';
import { ChannelsService } from './channels.service.js';

@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Get()
  async getChannels() {
    return this.channelsService.findAll();
  }

  @Post()
  async createChannel(
    @Body() body: { name: string; icon?: string; category?: string },
  ) {
    return this.channelsService.createChannel(body.name, body.icon, body.category);
  }

  @Patch(':id')
  async updateChannel(
    @Param('id') id: string,
    @Body() body: { name?: string; icon?: string; category?: string },
  ) {
    return this.channelsService.updateChannel(id, body);
  }

  @Delete(':id')
  async deleteChannel(@Param('id') id: string) {
    return this.channelsService.deleteChannel(id);
  }

  // ===== 類別管理 (Categories) =====
  @Get('categories')
  async getCategories() {
    return this.channelsService.getCategories();
  }

  @Post('categories')
  async createCategory(
    @Body()
    body: {
      name: string;
      description?: string;
      color?: string;
      icon?: string;
    },
  ) {
    return this.channelsService.createCategory(body);
  }

  @Patch('categories/:id')
  async updateCategory(
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      description?: string;
      color?: string;
      icon?: string;
    },
  ) {
    return this.channelsService.updateCategory(id, body);
  }

  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) {
    return this.channelsService.deleteCategory(id);
  }

  @Get(':id/applicable-cards')
  async getApplicableCards(@Param('id') id: string) {
    return this.channelsService.getApplicableCards(id);
  }
}

