import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { ownerPasswordPolicy } from '@collectify/contracts';

import { readRuntimeConfig, type RuntimeConfig } from '../../config/runtime-config';
import type { Database } from '../../database/database.service';
import * as schema from '../../database/schema';
import {
  DisabledPasswordRecoveryEmailDelivery,
  type PasswordRecoveryEmailDelivery,
} from '../password-recovery/password-recovery-email-delivery';

type BetterAuthDatabase = NonNullable<BetterAuthOptions['database']>;
type BetterAuthEmailAndPasswordOptions = NonNullable<
  BetterAuthOptions['emailAndPassword']
>;

interface CollectifyBetterAuthOptions extends BetterAuthOptions {
  database: BetterAuthDatabase;
  rateLimit: NonNullable<BetterAuthOptions['rateLimit']> & {
    enabled: boolean;
  };
  emailAndPassword: BetterAuthEmailAndPasswordOptions & {
    enabled: true;
    requireEmailVerification: false;
    minPasswordLength: number;
    maxPasswordLength: number;
    resetPasswordTokenExpiresIn: number;
    revokeSessionsOnPasswordReset: true;
    sendResetPassword: NonNullable<
      BetterAuthEmailAndPasswordOptions['sendResetPassword']
    >;
  };
  secret: string;
  baseURL: string;
  trustedOrigins: string[];
}

export function createCollectifyBetterAuth(
  db: Database,
  config: RuntimeConfig = readRuntimeConfig(),
  passwordRecoveryEmailDelivery: PasswordRecoveryEmailDelivery =
    new DisabledPasswordRecoveryEmailDelivery(),
) {
  const database = drizzleAdapter(db, {
    provider: 'pg',
    schema,
  });

  return betterAuth(
    createCollectifyBetterAuthOptions(
      database,
      config,
      passwordRecoveryEmailDelivery,
    ),
  );
}

export type CollectifyBetterAuth = ReturnType<
  typeof createCollectifyBetterAuth
>;

function createCollectifyBetterAuthOptions(
  database: BetterAuthDatabase,
  config: RuntimeConfig,
  passwordRecoveryEmailDelivery: PasswordRecoveryEmailDelivery,
): CollectifyBetterAuthOptions {
  return {
    database,
    rateLimit: {
      enabled: config.betterAuth.rateLimitEnabled,
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: ownerPasswordPolicy.minLength,
      maxPasswordLength: ownerPasswordPolicy.maxLength,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await passwordRecoveryEmailDelivery.sendResetLink({
          ownerId: user.id,
          email: user.email,
          url,
        });
      },
    },
    secret: config.betterAuth.secret,
    baseURL: config.betterAuth.baseUrl,
    trustedOrigins: config.frontendOrigins,
  };
}
