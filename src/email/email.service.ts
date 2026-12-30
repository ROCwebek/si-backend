import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { html, Mailer } from '@nestjs/mail';

// The emails SeenIt sends. html`` escapes every value it inserts.
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly redirectTo: string | undefined;

  constructor(
    private readonly mailer: Mailer,
    config: ConfigService,
  ) {
    const isProduction = config.get<string>('NODE_ENV') === 'production';

    // For development: test users like anna@example.com have no inbox, so send
    // every email here instead. Never in production, where it would hand the
    // users' reset codes to someone else.
    if (!isProduction) {
      this.redirectTo = config.get<string>('MAIL_REDIRECT_TO') || undefined;
    }

    if (this.redirectTo) {
      this.logger.warn(`All emails are redirected to ${this.redirectTo}`);
    }
  }

  async sendPasswordResetCode(to: string, code: string): Promise<void> {
    await this.mailer.send({
      to: this.redirectTo ?? to,
      // Not the code in the subject: it would show on a locked phone
      subject: 'Din kode til en ny adgangskode i SeenIt',
      html: html`
        <h1>Vælg en ny adgangskode</h1>
        <p>Skriv koden i SeenIt-appen for at vælge en ny adgangskode:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px">
          ${code}
        </p>
        <p>
          Koden virker i 15 minutter. Har du ikke bedt om en ny adgangskode, kan
          du se bort fra denne mail.
        </p>
      `,
    });
  }
}
