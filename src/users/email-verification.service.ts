import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { EmailService } from '../email/email.service.js';
import { UserEntity } from './entities/user.entity.js';

const verificationLifetimeMs = 24 * 60 * 60 * 1000;

// The token is 256 random bits, so a fast hash is enough: it can't be guessed
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly emailService: EmailService,
  ) {}

  // Gives the user a new verification link, which replaces any older one.
  // Sends in the background, so the response doesn't wait for the mail server.
  sendVerification(user: UserEntity): void {
    this.createAndSend(user).catch((error: unknown) => {
      this.logger.error(
        `Could not send verification email to user ${user.user_pk}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  // Answers the same whether or not the email exists, so nobody can use it to
  // find out who has an account
  async resendVerification(email: string): Promise<void> {
    const user = await this.userRepository.findOneBy({ user_email: email });

    if (user && !user.verified_at) {
      this.sendVerification(user);
    }
  }

  // false when the token is unknown, already used or expired
  async verifyEmail(token: string): Promise<boolean> {
    const user = await this.userRepository.findOneBy({
      verification_token_hash: hashToken(token),
    });

    if (
      !user ||
      !user.verification_expires_at ||
      user.verification_expires_at < new Date()
    ) {
      return false;
    }

    // Clearing the hash makes the link single-use
    await this.userRepository.update(
      { user_pk: user.user_pk },
      {
        verified_at: user.verified_at ?? new Date(),
        verification_token_hash: null,
        verification_expires_at: null,
      },
    );

    return true;
  }

  private async createAndSend(user: UserEntity): Promise<void> {
    const token = randomBytes(32).toString('base64url');

    await this.userRepository.update(
      { user_pk: user.user_pk },
      {
        verification_token_hash: hashToken(token),
        verification_expires_at: new Date(Date.now() + verificationLifetimeMs),
      },
    );

    await this.emailService.sendVerificationEmail(user.user_email, token);
  }
}
