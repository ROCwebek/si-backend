
import { Test, type TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PasswordResetService } from './password-reset.service.js';
import { EmailVerificationService } from '../users/email-verification.service.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import { vi } from 'vitest';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            validateUser: vi.fn(),
            login: vi.fn(),
          },
        },
        {
          provide: EmailVerificationService,
          useValue: {
            verifyEmail: vi.fn(),
            resendVerification: vi.fn(),
          },
        },
        {
          provide: PasswordResetService,
          useValue: {
            requestReset: vi.fn(),
            resetPassword: vi.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: vi.fn().mockReturnValue(true),
      })
      .overrideGuard(ThrottlerGuard)
      .useValue({
        canActivate: vi.fn().mockReturnValue(true),
      })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
