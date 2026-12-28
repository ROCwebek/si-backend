import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { vi } from 'vitest';
import { PasswordResetService } from './password-reset.service.js';
import { EmailService } from '../email/email.service.js';
import { UserEntity } from '../users/entities/user.entity.js';

const minute = 60 * 1000;

function makeUser(overrides: Partial<UserEntity> = {}): UserEntity {
  return Object.assign(new UserEntity(), {
    user_pk: 'user-1',
    user_email: 'navn@mail.dk',
    verified_at: new Date(),
    reset_code_hash: null,
    reset_code_expires_at: null,
    reset_code_attempts: 0,
    ...overrides,
  });
}

describe('PasswordResetService', () => {
  let service: PasswordResetService;
  const userRepository = {
    findOne: vi.fn(),
    update: vi.fn(),
  };
  const emailService = {
    sendPasswordResetCode: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    userRepository.update.mockResolvedValue({ affected: 1 });
    emailService.sendPasswordResetCode.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordResetService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get(PasswordResetService);
  });

  describe('requestReset', () => {
    it('only looks for regular users, not admins', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await service.requestReset('admin@example.com');

      expect(userRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { user_email: 'admin@example.com', role: { role: 'user' } },
        }),
      );
      expect(emailService.sendPasswordResetCode).not.toHaveBeenCalled();
    });

    it('emails a 6-digit code and stores only its hash', async () => {
      userRepository.findOne.mockResolvedValue(makeUser());

      await service.requestReset('navn@mail.dk');

      await vi.waitFor(() =>
        expect(emailService.sendPasswordResetCode).toHaveBeenCalled(),
      );
      const [to, code] = emailService.sendPasswordResetCode.mock.calls[0];
      const stored = userRepository.update.mock.calls[0][1];

      expect(to).toBe('navn@mail.dk');
      expect(code).toMatch(/^\d{6}$/);
      expect(stored.reset_code_hash).not.toContain(code);
      expect(await argon2.verify(stored.reset_code_hash, code)).toBe(true);
      expect(stored.reset_code_attempts).toBe(0);
    });

    it('does not send a new code within a minute of the last one', async () => {
      userRepository.findOne.mockResolvedValue(
        makeUser({
          reset_code_expires_at: new Date(Date.now() + 14.5 * minute),
        }),
      );

      await service.requestReset('navn@mail.dk');

      expect(userRepository.update).not.toHaveBeenCalled();
      expect(emailService.sendPasswordResetCode).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    async function userWithCode(
      code: string,
      overrides: Partial<UserEntity> = {},
    ) {
      return makeUser({
        reset_code_hash: await argon2.hash(code),
        reset_code_expires_at: new Date(Date.now() + 10 * minute),
        ...overrides,
      });
    }

    it('saves the new password and removes the code', async () => {
      userRepository.findOne.mockResolvedValue(await userWithCode('123456'));

      await service.resetPassword('navn@mail.dk', '123456', 'nyadgangskode');

      const saved = userRepository.update.mock.calls[1][1];
      expect(await argon2.verify(saved.user_password, 'nyadgangskode')).toBe(
        true,
      );
      expect(saved).toMatchObject({
        reset_code_hash: null,
        reset_code_expires_at: null,
        reset_code_attempts: 0,
      });
    });

    it('verifies the email of a user who had not clicked the link', async () => {
      userRepository.findOne.mockResolvedValue(
        await userWithCode('123456', { verified_at: null }),
      );

      await service.resetPassword('navn@mail.dk', '123456', 'nyadgangskode');

      expect(userRepository.update.mock.calls[1][1].verified_at).toBeInstanceOf(
        Date,
      );
    });

    it('refuses a wrong code but counts the attempt', async () => {
      userRepository.findOne.mockResolvedValue(await userWithCode('123456'));

      await expect(
        service.resetPassword('navn@mail.dk', '654321', 'nyadgangskode'),
      ).rejects.toThrow(BadRequestException);

      expect(userRepository.update).toHaveBeenCalledTimes(1);
      expect(userRepository.update.mock.calls[0][1]).toEqual({
        reset_code_attempts: expect.any(Function),
      });
    });

    it('refuses even the right code after 5 attempts', async () => {
      userRepository.findOne.mockResolvedValue(
        await userWithCode('123456', { reset_code_attempts: 5 }),
      );
      // The UPDATE ... WHERE reset_code_attempts < 5 matches no row
      userRepository.update.mockResolvedValueOnce({ affected: 0 });

      await expect(
        service.resetPassword('navn@mail.dk', '123456', 'nyadgangskode'),
      ).rejects.toThrow(BadRequestException);

      expect(userRepository.update).toHaveBeenCalledTimes(1);
    });

    it('refuses an expired code without counting an attempt', async () => {
      userRepository.findOne.mockResolvedValue(
        await userWithCode('123456', {
          reset_code_expires_at: new Date(Date.now() - minute),
        }),
      );

      await expect(
        service.resetPassword('navn@mail.dk', '123456', 'nyadgangskode'),
      ).rejects.toThrow('Koden er forkert eller udløbet');

      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('gives the same error for an unknown email', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(
        service.resetPassword('ukendt@mail.dk', '123456', 'nyadgangskode'),
      ).rejects.toThrow('Koden er forkert eller udløbet');
    });
  });
});
