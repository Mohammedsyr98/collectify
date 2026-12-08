import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'node:net';

import { getSetCookie } from '../../test-support/http-cookies';
import {
  createIntegrationDatabase,
  type IntegrationBackend,
  type IntegrationDatabase,
} from '../../test-support/integration-test-support';
import { createOwnerAuthClient } from '../../test-support/owner-auth-client';
import { AppModule } from '../../app.module';
import {
  passwordRecoveryEmailDeliveryToken,
  type PasswordRecoveryEmailDelivery,
} from './password-recovery.module';

type SentResetLink = {
  ownerId: string;
  email: string;
  url: string;
};

describe('Better Auth password recovery HTTP flow', () => {
  let postgres: IntegrationDatabase | undefined;
  let backend: IntegrationBackend | undefined;
  let ownerAuth: ReturnType<typeof createOwnerAuthClient> | undefined;
  let sentResetLinks: SentResetLink[];
  let deliveryError: Error | undefined;
  const previousNodeEnvironment = process.env.NODE_ENV;

  beforeAll(() => {
    process.env.NODE_ENV = 'production';
    postgres = createIntegrationDatabase();
  });

  beforeEach(async () => {
    await postgres!.reset();
    sentResetLinks = [];
    deliveryError = undefined;
    backend = await startPasswordRecoveryTestBackend({
      sendResetLink: async (link) => {
        if (deliveryError) {
          throw deliveryError;
        }

        sentResetLinks.push(link);
      },
    });
    ownerAuth = createOwnerAuthClient(backend.baseUrl);
  });

  afterEach(async () => {
    await backend?.app.close();
    backend = undefined;
  });

  afterAll(() => {
    if (previousNodeEnvironment === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnvironment;
    }
  });

  it('returns the same generic response for an unknown email without sending email', async () => {
    const response = await requestReset(
      'unknown@example.com',
      '203.0.113.10',
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: true,
      message: 'If this email exists in our system, check your email for the reset link',
    });
    expect(sentResetLinks).toEqual([]);
    await expect(
      postgres!.query('SELECT "id" FROM "verification"'),
    ).resolves.toEqual([]);
  });

  it('returns an identical generic response for known and unknown emails', async () => {
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });

    const unknownResponse = await requestReset(
      'unknown@example.com',
      '203.0.113.20',
    );
    const knownResponse = await requestReset(
      'owner@example.com',
      '203.0.113.21',
    );

    expect(knownResponse.status).toBe(unknownResponse.status);
    await expect(knownResponse.json()).resolves.toEqual(
      await unknownResponse.json(),
    );
    expect(sentResetLinks).toHaveLength(1);
    expect(sentResetLinks[0]).toMatchObject({ email: 'owner@example.com' });
  });

  it('keeps the generic response if email delivery rejects', async () => {
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    deliveryError = new Error('Private provider diagnostic.');

    const response = await requestReset('owner@example.com', '203.0.113.22');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: true,
      message: 'If this email exists in our system, check your email for the reset link',
    });
    expect(sentResetLinks).toEqual([]);
  });

  it('replaces old links, resets the password, and revokes every session', async () => {
    const signUpResponse = await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'tr',
      defaultCurrency: 'TRY',
    });
    expect(signUpResponse.status).toBe(200);
    const secondSessionResponse = await ownerAuth!.signInOwner({
      email: 'owner@example.com',
      password: 'old-password-123',
    });
    expect(secondSessionResponse.status).toBe(200);

    const firstRequest = await requestReset('owner@example.com', '203.0.113.11');
    const firstResponse = await firstRequest.json();
    const secondRequest = await requestReset('owner@example.com', '203.0.113.11');
    const secondResponse = await secondRequest.json();
    expect(firstResponse).toEqual(secondResponse);
    expect(firstResponse).toMatchObject({ status: true });
    expect(sentResetLinks).toHaveLength(2);
    expect(sentResetLinks[1]).toMatchObject({ email: 'owner@example.com' });

    const firstToken = getResetToken(sentResetLinks[0]!);
    const latestToken = getResetToken(sentResetLinks[1]!);
    const expiresAt = await postgres!.query<{
      more_than_59_minutes: boolean;
      within_60_minutes: boolean;
    }>(
      `SELECT
        "expires_at" > now() + interval '59 minutes' AS more_than_59_minutes,
        "expires_at" <= now() + interval '60 minutes' AS within_60_minutes
       FROM "verification" WHERE "identifier" = $1`,
      [`reset-password:${latestToken}`],
    );
    expect(expiresAt).toHaveLength(1);
    expect(expiresAt[0]).toEqual({
      more_than_59_minutes: true,
      within_60_minutes: true,
    });

    const firstLinkResponse = await openResetLink(firstToken);
    expect(firstLinkResponse.status).toBe(302);
    expect(firstLinkResponse.headers.get('location')).toContain('error=INVALID_TOKEN');

    const latestLinkResponse = await openResetLink(latestToken);
    expect(latestLinkResponse.status).toBe(302);
    expect(latestLinkResponse.headers.get('location')).toBe(
      `http://127.0.0.1/reset-password?token=${latestToken}`,
    );

    const resetResponse = await fetch(`${backend!.baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token: latestToken,
        newPassword: 'new-password-456',
      }),
    });
    expect(resetResponse.status).toBe(200);
    await expect(resetResponse.json()).resolves.toEqual({ status: true });

    const reusedTokenResponse = await fetch(
      `${backend!.baseUrl}/auth/reset-password`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          token: latestToken,
          newPassword: 'another-password-789',
        }),
      },
    );
    expect(reusedTokenResponse.status).toBe(400);
    await expect(reusedTokenResponse.json()).resolves.toMatchObject({
      code: 'INVALID_TOKEN',
    });

    const firstSession = await ownerAuth!.getSession(signUpResponse.headers);
    const secondSession = await ownerAuth!.getSession(secondSessionResponse.headers);
    await expect(firstSession.json()).resolves.toMatchObject({ authenticated: false });
    await expect(secondSession.json()).resolves.toMatchObject({ authenticated: false });

    const oldPasswordSignIn = await ownerAuth!.signInOwner({
      email: 'owner@example.com',
      password: 'old-password-123',
    });
    expect(oldPasswordSignIn.status).toBe(401);
    const newPasswordSignIn = await ownerAuth!.signInOwner({
      email: 'owner@example.com',
      password: 'new-password-456',
    });
    expect(newPasswordSignIn.status).toBe(200);
    expect(getSetCookie(newPasswordSignIn.headers)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('better-auth.session_token='),
      ]),
    );
  });

  it('redirects expired links with INVALID_TOKEN', async () => {
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'expired@example.com',
      password: 'password123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    await requestReset('expired@example.com', '203.0.113.12');
    const token = getResetToken(sentResetLinks[0]!);
    await postgres!.query(
      'UPDATE "verification" SET "expires_at" = now() - interval \'1 second\' WHERE "identifier" = $1',
      [`reset-password:${token}`],
    );

    const response = await openResetLink(token);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toContain('error=INVALID_TOKEN');
  });

  it('rejects reset passwords outside the public 8–128 character policy', async () => {
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    await requestReset('owner@example.com', '203.0.113.23');
    const token = getResetToken(sentResetLinks[0]!);

    const tooShort = await resetPassword(token, 'short7');
    const tooLong = await resetPassword(token, 'x'.repeat(129));
    const valid = await resetPassword(token, 'valid-password-123');

    expect(tooShort.status).toBe(400);
    await expect(tooShort.json()).resolves.toMatchObject({
      code: 'PASSWORD_TOO_SHORT',
    });
    expect(tooLong.status).toBe(400);
    await expect(tooLong.json()).resolves.toMatchObject({
      code: 'PASSWORD_TOO_LONG',
    });
    expect(valid.status).toBe(200);
  });

  it('limits production reset requests to three per minute per IP', async () => {
    const responseStatuses: number[] = [];

    for (const email of [
      'one@example.com',
      'two@example.com',
      'three@example.com',
      'four@example.com',
    ]) {
      responseStatuses.push(
        (await requestReset(email, '198.51.100.7')).status,
      );
    }

    expect(responseStatuses).toEqual([200, 200, 200, 429]);
  });

  function requestReset(email: string, ip: string): Promise<Response> {
    return fetch(`${backend!.baseUrl}/auth/request-password-reset`, {
      method: 'POST',
      headers: {
        origin: 'http://127.0.0.1',
        'x-forwarded-for': ip,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        email,
        redirectTo: 'http://127.0.0.1/reset-password',
      }),
    });
  }

  function openResetLink(token: string): Promise<Response> {
    return fetch(
      `${backend!.baseUrl}/auth/reset-password/${token}?callbackURL=${encodeURIComponent('http://127.0.0.1/reset-password')}`,
      { redirect: 'manual' },
    );
  }

  function resetPassword(token: string, newPassword: string): Promise<Response> {
    return fetch(`${backend!.baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
  }
});

async function startPasswordRecoveryTestBackend(
  passwordRecoveryEmailDelivery: PasswordRecoveryEmailDelivery,
): Promise<IntegrationBackend> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(passwordRecoveryEmailDeliveryToken)
    .useValue(passwordRecoveryEmailDelivery)
    .compile();
  const app = moduleRef.createNestApplication();

  app.setGlobalPrefix('api');
  await app.listen(0);

  const address = app.getHttpServer().address() as AddressInfo;

  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}/api`,
  };
}

function getResetToken(sentResetLink: SentResetLink): string {
  const token = new URL(sentResetLink.url).pathname.split('/').at(-1);

  if (!token) {
    throw new Error('Expected the reset link to contain a token.');
  }

  return token;
}
