import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { randomInt } from 'node:crypto';
import { LessThan, Repository } from 'typeorm';
import { EmailService } from '../email/email.service.js';
import { UserEntity } from '../users/entities/user.entity.js';

const codeLifetimeMs = 15 * 60 * 1000;
const maxAttempts = 5;
// A new code is not sent while the last one is younger than this
const resendCooldownMs = 60 * 1000;

// One message for every reason a code is refused, so it doesn't tell whether
// the email exists, the code is wrong or it has expired
function invalidCode(): BadRequestException {
  return new BadRequestException('Koden er forkert eller udløbet');
}

// Forgot password for the app: a 6-digit code by email instead of a link.
// Only regular users; admins log in on si-web, which has no reset flow.
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly emailService: EmailService,
  ) {}

  // Answers the same whether or not the email exists, and sends in the
  // background, so the response time doesn't give that away either
  async requestReset(email: string): Promise<void> {
    const user = await this.findRegularUser(email);

    if (!user || this.hasRecentCode(user)) {
      return;
    }

    this.createAndSend(user).catch((error: unknown) => {
      this.logger.error(
        `Could not send reset code to user ${user.user_pk}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.findRegularUser(email);

    if (
      !user ||
      !user.reset_code_hash ||
      !user.reset_code_expires_at ||
      user.reset_code_expires_at < new Date()
    ) {
      throw invalidCode();
    }

    // Count the attempt before checking the code, in one atomic UPDATE, so
    // parallel requests can't get more than 5 guesses on a 6-digit code
    const counted = await this.userRepository.update(
      { user_pk: user.user_pk, reset_code_attempts: LessThan(maxAttempts) },
      { reset_code_attempts: () => 'reset_code_attempts + 1' },
    );

    if (!counted.affected) {
      throw invalidCode();
    }

    if (!(await argon2.verify(user.reset_code_hash, code))) {
      throw invalidCode();
    }

    await this.userRepository.update(
      { user_pk: user.user_pk },
      {
        user_password: await argon2.hash(newPassword, {
          type: argon2.argon2id,
        }),
        reset_code_hash: null,
        reset_code_expires_at: null,
        reset_code_attempts: 0,
        // The code proved that the user owns the email
        verified_at: user.verified_at ?? new Date(),
      },
    );
  }

  private findRegularUser(email: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({
      where: { user_email: email, role: { role: 'user' } },
      relations: { role: true },
    });
  }

  private hasRecentCode(user: UserEntity): boolean {
    if (!user.reset_code_expires_at) {
      return false;
    }

    const sentAt = user.reset_code_expires_at.getTime() - codeLifetimeMs;

    return Date.now() - sentAt < resendCooldownMs;
  }

  private async createAndSend(user: UserEntity): Promise<void> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');

    // A new code replaces the old one and gets 5 fresh attempts. It's stored
    // with argon2, because a fast hash of 1 million possible codes is cracked
    // in no time if the database leaks.
    await this.userRepository.update(
      { user_pk: user.user_pk },
      {
        reset_code_hash: await argon2.hash(code, { type: argon2.argon2id }),
        reset_code_expires_at: new Date(Date.now() + codeLifetimeMs),
        reset_code_attempts: 0,
      },
    );

    await this.emailService.sendPasswordResetCode(user.user_email, code);
  }
}
