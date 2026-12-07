import { Logger, Module } from '@nestjs/common';

import { readRuntimeConfig } from '../../config/runtime-config';
import { DatabaseModule } from '../../database/database.module';
import { DatabaseService } from '../../database/database.service';
import {
  BrevoPasswordRecoveryEmailDelivery,
  DisabledPasswordRecoveryEmailDelivery,
  type PasswordRecoveryEmailDelivery,
} from './password-recovery-email-delivery';

export const passwordRecoveryEmailDeliveryToken = Symbol(
  'passwordRecoveryEmailDelivery',
);

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: passwordRecoveryEmailDeliveryToken,
      inject: [DatabaseService],
      useFactory: (databaseService: DatabaseService) => {
        const config = readRuntimeConfig();
        const { apiKey, senderEmail, senderName } =
          config.passwordRecoveryEmail;

        if (!config.passwordRecoveryEmail.enabled || !apiKey || !senderEmail) {
          new Logger(PasswordRecoveryModule.name).warn(
            'Brevo is not configured; password recovery email delivery is disabled.',
          );

          return new DisabledPasswordRecoveryEmailDelivery();
        }

        return new BrevoPasswordRecoveryEmailDelivery(
          databaseService.db,
          { apiKey, senderEmail, senderName },
          new Logger(PasswordRecoveryModule.name),
        );
      },
    },
  ],
  exports: [passwordRecoveryEmailDeliveryToken],
})
export class PasswordRecoveryModule {}

export type { PasswordRecoveryEmailDelivery };
