import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { PasswordResetService } from './password-reset.service.js';
import { EmailModule } from '../email/email.module.js';
import { UserEntity } from '../users/entities/user.entity.js';

@Module({
  imports: [
    UsersModule,
    EmailModule,
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.registerAsync({
      // Makes JwtService available in every module, so JwtAuthGuard works in
      // UsersModule without it importing AuthModule (which would be circular)
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');

        if (!secret) {
          throw new Error('JWT_SECRET mangler i .env');
        }

        return {
          secret,
          signOptions: {
            expiresIn: '15m',
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordResetService,
    JwtAuthGuard,
    RolesGuard
  ],
  exports: [JwtModule, UsersModule, JwtAuthGuard, RolesGuard],})
  
export class AuthModule {}