import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { SeedService } from './database/seed.service.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.setGlobalPrefix('api');

  // 初始化種子資料
  const seedService = app.get(SeedService);
  await seedService.seed();

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`KIIRO API running on http://localhost:${port}/api`);
}

bootstrap();
