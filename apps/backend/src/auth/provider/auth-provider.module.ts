import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';

import { DatabaseModule } from '../../database/database.module';
import { DatabaseService } from '../../database/database.service';
import {
  PasswordRecoveryModule,
  passwordRecoveryEmailDeliveryToken,
  type PasswordRecoveryEmailDelivery,
} from '../password-recovery/password-recovery.module';
import { readRuntimeConfig } from '../../config/runtime-config';
import { AuthProviderService } from './auth-provider.service';
import { createCollectifyBetterAuth } from './better-auth.factory';

@Module({
  imports: [
    DatabaseModule,
    BetterAuthModule.forRootAsync({
      imports: [DatabaseModule, PasswordRecoveryModule],
      inject: [DatabaseService, passwordRecoveryEmailDeliveryToken],
      useFactory: (
        databaseService: DatabaseService,
        passwordRecoveryEmailDelivery: PasswordRecoveryEmailDelivery,
      ) => ({
        auth: createCollectifyBetterAuth(
          databaseService.db,
          readRuntimeConfig(),
          passwordRecoveryEmailDelivery,
        ),
      }),
    }),
  ],
  providers: [AuthProviderService],
  exports: [AuthProviderService],
})
export class AuthProviderModule {}
