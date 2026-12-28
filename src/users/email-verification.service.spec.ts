import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { vi } from 'vitest';
import { EmailVerificationService } from './email-verification.service.js';
import { EmailService } from '../email/email.service.js';
import { UserEntity } from './entities/user.entity.js';

function makeUser(overrides: Partial<UserEntity> = {}): UserEntity {
  return Object.assign(new UserEntity(), {
    user_pk: 'user-1',
    user_email: 'navn@mail.dk',
    verified_at: null,
    verification_token_hash: null,
    verification_expires_at: null,
    ...overrides,
  });
}

describe('EmailVerificationService', () => {
  let service: EmailVerificationService;
  const userRepository = {
    findOneBy: vi.fn(),
    update: vi.fn(),
  };
  const emailService = {
    sendVerificationEmail: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    userRepository.update.mockResolvedValue({ affected: 1 });
    emailService.sendVerificationEmail.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailVerificationService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get(EmailVerificationService);
  });

  it('emails a token and stores only its SHA-256 hash', async () => {
    service.sendVerification(makeUser());

    await vi.waitFor(() =>
      expect(emailService.sendVerificationEmail).toHaveBeenCalled(),
    );
    const token = emailService.sendVerificationEmail.mock.calls[0][1];
    const stored = userRepository.update.mock.calls[0][1];

    expect(stored.verification_token_hash).toBe(
      createHash('sha256').update(token).digest('hex'),
    );
    expect(stored.verification_expires_at.getTime()).toBeGreaterThan(
      Date.now(),
    );
  });

  it('verifies the user and makes the link single-use', async () => {
    userRepository.findOneBy.mockResolvedValue(
      makeUser({ verification_expires_at: new Date(Date.now() + 60_000) }),
    );

    expect(await service.verifyEmail('token')).toBe(true);
    expect(userRepository.update.mock.calls[0][1]).toMatchObject({
      verified_at: expect.any(Date),
      verification_token_hash: null,
      verification_expires_at: null,
    });
  });

  it('refuses an expired link', async () => {
    userRepository.findOneBy.mockResolvedValue(
      makeUser({ verification_expires_at: new Date(Date.now() - 60_000) }),
    );

    expect(await service.verifyEmail('token')).toBe(false);
    expect(userRepository.update).not.toHaveBeenCalled();
  });

  it('refuses an unknown or used link', async () => {
    userRepository.findOneBy.mockResolvedValue(null);

    expect(await service.verifyEmail('token')).toBe(false);
  });

  it('sends no new link to a user who is already verified', async () => {
    userRepository.findOneBy.mockResolvedValue(
      makeUser({ verified_at: new Date() }),
    );

    await service.resendVerification('navn@mail.dk');

    expect(userRepository.update).not.toHaveBeenCalled();
    expect(emailService.sendVerificationEmail).not.toHaveBeenCalled();
  });
});
