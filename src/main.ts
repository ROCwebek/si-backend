import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // In production Caddy sits in front (si-infra). Trusting proxies on private
  // addresses makes req.ip the client's IP from X-Forwarded-For instead of
  // Caddy's, so rate limits apply per client and not to everyone at once.
  app.set('trust proxy', ['loopback', 'uniquelocal']);
  app.setGlobalPrefix('api');

  if (process.env.NODE_ENV === 'development') {
    app.enableCors({ origin: ['http://localhost:8081'] });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
