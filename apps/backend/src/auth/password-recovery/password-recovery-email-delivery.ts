import type { Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type { Database } from '../../database/database.service';
import { ownerProfiles } from '../../database/schema';

export interface PasswordRecoveryEmailDelivery {
  sendResetLink(input: {
    ownerId: string;
    email: string;
    url: string;
  }): Promise<void>;
}

export type BrevoPasswordRecoverySettings = {
  apiKey: string;
  senderEmail: string;
  senderName: string;
};

export class DisabledPasswordRecoveryEmailDelivery
  implements PasswordRecoveryEmailDelivery
{
  async sendResetLink(): Promise<void> {}
}

export class BrevoPasswordRecoveryEmailDelivery
  implements PasswordRecoveryEmailDelivery
{
  constructor(
    private readonly database: Database,
    private readonly settings: BrevoPasswordRecoverySettings,
    private readonly logger: Pick<Logger, 'warn'>,
  ) {}

  async sendResetLink(input: {
    ownerId: string;
    email: string;
    url: string;
  }): Promise<void> {
    try {
      const [profile] = await this.database
        .select({ preferredLanguage: ownerProfiles.preferredLanguage })
        .from(ownerProfiles)
        .where(eq(ownerProfiles.userId, input.ownerId))
        .limit(1);
      const locale = profile?.preferredLanguage ?? 'en';
      const message = recoveryEmailMessages[locale];

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': this.settings.apiKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender: {
            email: this.settings.senderEmail,
            name: this.settings.senderName,
          },
          to: [{ email: input.email }],
          subject: message.subject,
          textContent: message.text(input.url),
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        throw new Error('Brevo rejected the password recovery email.');
      }
    } catch {
      this.logger.warn('Password recovery email delivery failed.');
    }
  }
}

const recoveryEmailMessages = {
  en: {
    subject: 'Reset your Collectify password',
    text: (url: string) =>
      `We received a request to reset your Collectify password.\n\nUse this link to choose a new password:\n${url}\n\nThis link expires in one hour. If you did not request this change, you can ignore this email.`,
  },
  tr: {
    subject: 'Collectify şifrenizi sıfırlayın',
    text: (url: string) =>
      `Collectify şifrenizi sıfırlamak için bir istek aldık.\n\nYeni bir şifre belirlemek için bu bağlantıyı kullanın:\n${url}\n\nBu bağlantının süresi bir saat içinde dolar. Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`,
  },
  ar: {
    subject: 'إعادة تعيين كلمة مرور Collectify',
    text: (url: string) =>
      `تلقينا طلبًا لإعادة تعيين كلمة مرور Collectify.\n\nاستخدم هذا الرابط لاختيار كلمة مرور جديدة:\n${url}\n\nتنتهي صلاحية هذا الرابط خلال ساعة واحدة. إذا لم تطلب ذلك، يمكنك تجاهل هذا البريد الإلكتروني.`,
  },
} satisfies Record<
  'en' | 'tr' | 'ar',
  { subject: string; text: (url: string) => string }
>;
