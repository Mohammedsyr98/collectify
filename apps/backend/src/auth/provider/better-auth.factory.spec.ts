import type { BetterAuthOptions } from 'better-auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RuntimeConfig } from '../../config/runtime-config';
import type { Database } from '../../database/database.service';
import * as schema from '../../database/schema';
import { createCollectifyBetterAuth } from './better-auth.factory';

const mocks = vi.hoisted(() => ({
  betterAuth: vi.fn(),
  databaseAdapter: { adapter: 'database' },
  drizzleAdapter: vi.fn(),
}));

vi.mock('@better-auth/drizzle-adapter', () => ({
  drizzleAdapter: mocks.drizzleAdapter,
}));

vi.mock('better-auth', () => ({
  betterAuth: mocks.betterAuth,
}));

describe('createCollectifyBetterAuth', () => {
  beforeEach(() => {
    mocks.betterAuth.mockReset();
    mocks.drizzleAdapter.mockReset();
    mocks.betterAuth.mockImplementation((options: BetterAuthOptions) => ({
      options,
    }));
    mocks.drizzleAdapter.mockReturnValue(mocks.databaseAdapter);
  });

  it('builds Better Auth with the Drizzle adapter and runtime config', async () => {
    const db = {} as Database;
    const runtimeConfig: RuntimeConfig = {
      port: 3000,
      frontendOrigins: [
        'http://localhost:5173',
        'https://collectify.example.test',
      ],
      betterAuth: {
        secret: 'test-secret-with-at-least-32-characters',
        baseUrl: 'http://localhost:3000/api/auth',
        rateLimitEnabled: false,
      },
      passwordRecoveryEmail: {
        enabled: false,
        apiKey: null,
        senderEmail: null,
        senderName: 'Collectify',
      },
    };
    const emailDelivery = {
      sendResetLink: vi.fn().mockResolvedValue(undefined),
    };

    const auth = createCollectifyBetterAuth(db, runtimeConfig, emailDelivery);

    expect(mocks.drizzleAdapter).toHaveBeenCalledWith(db, {
      provider: 'pg',
      schema,
    });
    expect(mocks.betterAuth).toHaveBeenCalledWith({
      database: mocks.databaseAdapter,
      rateLimit: { enabled: false },
      emailAndPassword: {
        enabled: true,
        requireEmailVerification: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        resetPasswordTokenExpiresIn: 3600,
        revokeSessionsOnPasswordReset: true,
        sendResetPassword: expect.any(Function),
      },
      secret: 'test-secret-with-at-least-32-characters',
      baseURL: 'http://localhost:3000/api/auth',
      trustedOrigins: [
        'http://localhost:5173',
        'https://collectify.example.test',
      ],
    });
    expect(auth).toEqual({
      options: mocks.betterAuth.mock.calls[0]?.[0],
    });

    await auth.options.emailAndPassword.sendResetPassword({
      user: {
        id: 'owner-123',
        email: 'owner@example.com',
        name: 'Owner',
        emailVerified: false,
        image: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      url: 'https://backend.example/api/auth/reset-password/token',
      token: 'token',
    });

    expect(emailDelivery.sendResetLink).toHaveBeenCalledWith({
      ownerId: 'owner-123',
      email: 'owner@example.com',
      url: 'https://backend.example/api/auth/reset-password/token',
    });
  });
});
