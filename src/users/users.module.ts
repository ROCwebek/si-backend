import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UserEntity } from './entities/user.entity.js';
import { RoleEntity } from './entities/role.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailModule } from '../email/email.module.js';
import { EmailVerificationService } from './email-verification.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([
    UserEntity,
    RoleEntity
  ]), EmailModule],
  providers: [UsersService, EmailVerificationService],
  controllers: [UsersController],
  exports: [UsersService, EmailVerificationService]
})
export class UsersModule {}
