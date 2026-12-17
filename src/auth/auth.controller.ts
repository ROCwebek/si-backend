import {
  Controller,
  HttpCode,
  Post,
  Body,
  Get,
  Header,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { EmailDto } from './dto/email.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PasswordResetService } from './password-reset.service.js';
import { verifyEmailPage } from './verify-email-page.js';
import { EmailVerificationService } from '../users/email-verification.service.js';
import type { AuthenticatedRequest } from './types/authenticated-request.type.js';

// Limits per client IP, against guessing passwords and codes and against
// filling someone's inbox. The default from app.module.ts covers the rest.
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: minutes(1) } })
  async login(@Body() body: LoginDto) {
    const user = await this.authService.validateUser(
      body.email,
      body.password,
    );

    return this.authService.login(user);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() request: AuthenticatedRequest) {
    return {
      userId: request.user.sub,
    };
  }

  // Opened in the browser from the link in the verification email
  @Get('verify-email')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async verifyEmail(@Query('token') token?: string): Promise<string> {
    const isVerified =
      typeof token === 'string' &&
      (await this.emailVerificationService.verifyEmail(token));

    return verifyEmailPage(isVerified);
  }

  @Post('resend-verification')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  async resendVerification(@Body() body: EmailDto) {
    await this.emailVerificationService.resendVerification(body.email);

    return {
      message:
        'Hvis e-mailen har en konto, der ikke er bekræftet, har vi sendt et nyt link.',
    };
  }

  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  async forgotPassword(@Body() body: EmailDto) {
    await this.passwordResetService.requestReset(body.email);

    return { message: 'Hvis e-mailen har en konto, har vi sendt en kode.' };
  }

  @Post('reset-password')
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  async resetPassword(@Body() body: ResetPasswordDto): Promise<void> {
    await this.passwordResetService.resetPassword(
      body.email,
      body.code,
      body.password,
    );
  }
}
