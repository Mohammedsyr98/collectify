import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { getSetCookie } from '../../test-support/http-cookies';
import {
  createIntegrationDatabase,
  startIntegrationBackend,
  type IntegrationBackend,
  type IntegrationDatabase,
} from '../../test-support/integration-test-support';
import { createOwnerAuthClient } from '../../test-support/owner-auth-client';

type BrevoEmail = {
  to: { email: string }[];
  subject: string;
  textContent: string;
};

describe('Better Auth password recovery HTTP flow', () => {
  let postgres: IntegrationDatabase | undefined;
  let backend: IntegrationBackend | undefined;
  let ownerAuth: ReturnType<typeof createOwnerAuthClient> | undefined;
  const previousNodeEnvironment = process.env.NODE_ENV;

  beforeAll(() => {
    process.env.NODE_ENV = 'production';
    postgres = createIntegrationDatabase();
  });

  beforeEach(async () => {
    await postgres!.reset();
    backend = await startIntegrationBackend();
    ownerAuth = createOwnerAuthClient(backend.baseUrl);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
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
    const brevoEmails = stubBrevoEmailDelivery();
    const response = await requestReset(
      'unknown@example.com',
      '203.0.113.10',
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: true,
      message: 'If this email exists in our system, check your email for the reset link',
    });
    expect(brevoEmails).toEqual([]);
    await expect(
      postgres!.query('SELECT "id" FROM "verification"'),
    ).resolves.toEqual([]);
  });

  it('returns an identical generic response for known and unknown emails', async () => {
    const brevoEmails = stubBrevoEmailDelivery();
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
    expect(brevoEmails).toHaveLength(1);
  });

  it('keeps the generic response when delivery fails for a known email', async () => {
    const brevoEmails = stubBrevoEmailDelivery(503);
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });

    const response = await requestReset('owner@example.com', '203.0.113.22');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: true,
      message: 'If this email exists in our system, check your email for the reset link',
    });
    expect(brevoEmails).toHaveLength(1);
  });

  it('replaces old links, resets the password, and revokes every session', async () => {
    const brevoEmails = stubBrevoEmailDelivery();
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
    expect(brevoEmails).toHaveLength(2);
    expect(brevoEmails[1]).toMatchObject({
      to: [{ email: 'owner@example.com' }],
      subject: 'Collectify şifrenizi sıfırlayın',
    });

    const firstToken = getResetToken(brevoEmails[0]!);
    const latestToken = getResetToken(brevoEmails[1]!);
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
    const brevoEmails = stubBrevoEmailDelivery();
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'expired@example.com',
      password: 'password123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    await requestReset('expired@example.com', '203.0.113.12');
    const token = getResetToken(brevoEmails[0]!);
    await postgres!.query(
      'UPDATE "verification" SET "expires_at" = now() - interval \'1 second\' WHERE "identifier" = $1',
      [`reset-password:${token}`],
    );

    const response = await openResetLink(token);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toContain('error=INVALID_TOKEN');
  });

  it('rejects reset passwords outside the public 8–128 character policy', async () => {
    const brevoEmails = stubBrevoEmailDelivery();
    await ownerAuth!.signUpOwner({
      name: 'Owner',
      email: 'owner@example.com',
      password: 'old-password-123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    await requestReset('owner@example.com', '203.0.113.23');
    const token = getResetToken(brevoEmails[0]!);

    const tooShort = await resetPassword(token, 'short7');
    const tooLong = await resetPassword(token, 'x'.repeat(129));
    const valid = await resetPassword(token, 'valid-password-123');

    expect(tooShort.status).toBe(400);
    expect(tooLong.status).toBe(400);
    expect(valid.status).toBe(200);
  });

  it('limits production reset requests to three per minute per IP', async () => {
    stubBrevoEmailDelivery();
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

function stubBrevoEmailDelivery(responseStatus = 201): BrevoEmail[] {
  const emails: BrevoEmail[] = [];
  const realFetch = globalThis.fetch;

  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      if (String(input) === 'https://api.brevo.com/v3/smtp/email') {
        emails.push(JSON.parse(String(init?.body)) as BrevoEmail);
        return new Response(null, { status: responseStatus });
      }

      return realFetch(input, init);
    },
  );

  return emails;
}

function getResetToken(email: BrevoEmail): string {
  const match = email.textContent.match(/https?:\/\/\S+/);

  if (!match) {
    throw new Error('Expected the reset email to contain a link.');
  }

  const resetUrl = new URL(match[0]);
  const token = resetUrl.pathname.split('/').at(-1);

  if (!token) {
    throw new Error('Expected the reset link to contain a token.');
  }

  return token;
}
