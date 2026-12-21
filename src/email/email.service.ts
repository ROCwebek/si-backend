import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { html, Mailer } from '@nestjs/mail';

// The emails SeenIt sends. html`` escapes every value it inserts.
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly publicUrl: string;
  private readonly redirectTo: string | undefined;

  constructor(
    private readonly mailer: Mailer,
    config: ConfigService,
  ) {
    const publicUrl = config.get<string>('PUBLIC_URL');
    const isProduction = config.get<string>('NODE_ENV') === 'production';

    if (!publicUrl && isProduction) {
      this.logger.warn(
        'PUBLIC_URL is not set, so verification links point to localhost',
      );
    }

    // The backend's address as users reach it, used in links in the emails
    this.publicUrl = (
      publicUrl ?? `http://localhost:${config.get<string>('PORT') ?? 3000}`
    ).replace(/\/+$/, '');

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

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const link = `${this.publicUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`;

    await this.mailer.send({
      to: this.redirectTo ?? to,
      subject: 'Bekræft din e-mail til SeenIt',
      html: html`
        <h1>Velkommen til SeenIt</h1>
        <p>Klik på linket for at bekræfte din e-mail og aktivere din konto:</p>
        <p><a href="${link}">Bekræft min e-mail</a></p>
        <p>
          Linket virker i 24 timer og kan kun bruges én gang. Har du ikke
          oprettet en konto, kan du se bort fra denne mail.
        </p>
      `,
    });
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
          Koden virker i 15 minutter. Har du ikke bedt om en ny adgangskode,
          kan du se bort fra denne mail.
        </p>
      `,
    });
  }
}
