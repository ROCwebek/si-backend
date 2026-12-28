import { ConfigService } from '@nestjs/config';
import type { Mailer } from '@nestjs/mail';
import { vi } from 'vitest';
import { EmailService } from './email.service.js';

describe('EmailService', () => {
  const send = vi.fn();

  function createService(env: Record<string, string>): EmailService {
    return new EmailService(
      { send } as unknown as Mailer,
      new ConfigService(env),
    );
  }

  beforeEach(() => {
    send.mockReset();
  });

  it('sends to the user when MAIL_REDIRECT_TO is empty', async () => {
    const service = createService({ MAIL_REDIRECT_TO: '' });

    await service.sendPasswordResetCode('anna@example.com', '123456');

    expect(send.mock.calls[0][0].to).toBe('anna@example.com');
  });

  it('sends every email to MAIL_REDIRECT_TO in development', async () => {
    const service = createService({ MAIL_REDIRECT_TO: 'dev@mail.dk' });

    await service.sendPasswordResetCode('anna@example.com', '123456');
    await service.sendVerificationEmail('anna@example.com', 'token');

    expect(send.mock.calls.map(([message]) => message.to)).toEqual([
      'dev@mail.dk',
      'dev@mail.dk',
    ]);
  });

  it('ignores MAIL_REDIRECT_TO in production', async () => {
    const service = createService({
      NODE_ENV: 'production',
      PUBLIC_URL: 'https://api.example.test',
      MAIL_REDIRECT_TO: 'dev@mail.dk',
    });

    await service.sendPasswordResetCode('anna@example.com', '123456');

    expect(send.mock.calls[0][0].to).toBe('anna@example.com');
  });
});
