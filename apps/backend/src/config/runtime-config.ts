export interface RuntimeConfig {
  port: number;
  frontendOrigins: string[];
  betterAuth: {
    secret: string;
    baseUrl: string;
    rateLimitEnabled: boolean;
  };
  passwordRecoveryEmail: {
    enabled: boolean;
    apiKey: string | null;
    senderEmail: string | null;
    senderName: string;
  };
}

export function readRuntimeConfig(env: NodeJS.ProcessEnv = process.env): RuntimeConfig {
  const parsedPort = Number.parseInt(env.PORT ?? '3000', 10);
  const port = Number.isNaN(parsedPort) ? 3000 : parsedPort;
  const betterAuthSecret = readBetterAuthSecret(env);
  const brevoApiKey = env.BREVO_API_KEY?.trim() || null;
  const brevoSenderEmail = env.BREVO_SENDER_EMAIL?.trim() || null;

  if (Boolean(brevoApiKey) !== Boolean(brevoSenderEmail)) {
    throw new Error(
      'BREVO_API_KEY and BREVO_SENDER_EMAIL must be configured together.',
    );
  }

  if (env.NODE_ENV === 'production' && (!brevoApiKey || !brevoSenderEmail)) {
    throw new Error(
      'BREVO_API_KEY and BREVO_SENDER_EMAIL are required in production.',
    );
  }

  return {
    port,
    frontendOrigins: (env.FRONTEND_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    betterAuth: {
      secret: betterAuthSecret,
      baseUrl: env.BETTER_AUTH_URL ?? `http://localhost:${port}/api/auth`,
      rateLimitEnabled: env.NODE_ENV === 'production',
    },
    passwordRecoveryEmail: {
      enabled: Boolean(brevoApiKey && brevoSenderEmail),
      apiKey: brevoApiKey,
      senderEmail: brevoSenderEmail,
      senderName: env.BREVO_SENDER_NAME?.trim() || 'Collectify',
    },
  };
}

function readBetterAuthSecret(env: NodeJS.ProcessEnv): string {
  if (env.BETTER_AUTH_SECRET) {
    return env.BETTER_AUTH_SECRET;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('BETTER_AUTH_SECRET is required in production.');
  }

  return 'collectify-dev-auth-secret-change-before-production';
}
