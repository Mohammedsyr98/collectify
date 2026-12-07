import { describe, expect, it } from 'vitest';

import { readRuntimeConfig } from './runtime-config';

describe('readRuntimeConfig', () => {
  it('reads backend runtime configuration from env', () => {
    const config = readRuntimeConfig({
      PORT: '4000',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
      BETTER_AUTH_URL: 'http://localhost:4000/api/auth',
      FRONTEND_ORIGIN: 'http://localhost:5173, https://collectify.example.test ',
    });

    expect(config).toEqual({
      port: 4000,
      frontendOrigins: [
        'http://localhost:5173',
        'https://collectify.example.test',
      ],
      betterAuth: {
        secret: 'test-secret-with-at-least-32-characters',
        baseUrl: 'http://localhost:4000/api/auth',
        rateLimitEnabled: false,
      },
      passwordRecoveryEmail: {
        enabled: false,
        apiKey: null,
        senderEmail: null,
        senderName: 'Collectify',
      },
    });
  });

  it('uses local development defaults', () => {
    const config = readRuntimeConfig({});

    expect(config).toEqual({
      port: 3000,
      frontendOrigins: ['http://localhost:5173'],
      betterAuth: {
        secret: 'collectify-dev-auth-secret-change-before-production',
        baseUrl: 'http://localhost:3000/api/auth',
        rateLimitEnabled: false,
      },
      passwordRecoveryEmail: {
        enabled: false,
        apiKey: null,
        senderEmail: null,
        senderName: 'Collectify',
      },
    });
  });

  it('requires an explicit Better Auth secret in production', () => {
    expect(() => readRuntimeConfig({ NODE_ENV: 'production' })).toThrow(
      'BETTER_AUTH_SECRET is required in production.',
    );
  });

  it('reads complete Brevo credentials and defaults the sender name', () => {
    const config = readRuntimeConfig({
      NODE_ENV: 'production',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
      BREVO_API_KEY: 'brevo-test-key',
      BREVO_SENDER_EMAIL: 'noreply@example.com',
    });

    expect(config.passwordRecoveryEmail).toEqual({
      enabled: true,
      apiKey: 'brevo-test-key',
      senderEmail: 'noreply@example.com',
      senderName: 'Collectify',
    });
  });

  it('rejects partial Brevo configuration in every environment', () => {
    expect(() =>
      readRuntimeConfig({ BREVO_API_KEY: 'brevo-test-key' }),
    ).toThrow('BREVO_API_KEY and BREVO_SENDER_EMAIL must be configured together.');
  });

  it('requires Brevo credentials in production', () => {
    expect(() =>
      readRuntimeConfig({
        NODE_ENV: 'production',
        BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
      }),
    ).toThrow('BREVO_API_KEY and BREVO_SENDER_EMAIL are required in production.');
  });
});
