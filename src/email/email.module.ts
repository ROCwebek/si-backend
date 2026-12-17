import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { EmailService } from './email.service.js';

@Module({
  imports: [
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const host = config.get<string>('MAIL_HOST');

        // Without SMTP settings (e.g. docker compose for development) the mails
        // are written to the log instead, verification link and reset code included
        if (!host) {
          return {
            transport: new LogMailTransport(),
            from: 'SeenIt <no-reply@seenit.local>',
          };
        }

        return {
          // Gmail: host smtp.gmail.com, port 587 and an app password, see README
          transport: new SmtpTransport({
            host,
            port: Number(config.get<string>('MAIL_PORT') ?? 587),
            auth: {
              user: config.getOrThrow<string>('MAIL_USER'),
              pass: config.getOrThrow<string>('MAIL_PASSWORD'),
            },
          }),
          from: config.getOrThrow<string>('MAIL_FROM'),
        };
      },
    }),
  ],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
