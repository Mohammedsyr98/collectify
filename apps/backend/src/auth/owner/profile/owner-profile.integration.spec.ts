import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getSetCookie, toCookieHeader } from '../../../test-support/http-cookies';
import {
  createIntegrationDatabase,
  startIntegrationBackend,
  type IntegrationBackend,
  type IntegrationDatabase,
} from '../../../test-support/integration-test-support';
import { createOwnerAuthClient } from '../../../test-support/owner-auth-client';

describe('PATCH /owner/profile', () => {
  let postgres: IntegrationDatabase | undefined;
  let backend: IntegrationBackend | undefined;
  let ownerAuth: ReturnType<typeof createOwnerAuthClient> | undefined;

  beforeAll(async () => {
    postgres = createIntegrationDatabase();
    backend = await startIntegrationBackend();
    ownerAuth = createOwnerAuthClient(backend.baseUrl);
  });

  beforeEach(async () => {
    await postgres!.reset();
  });

  afterAll(async () => {
    await backend?.app.close();
  });

  it('updates and returns preferences for the signed-in owner only', async () => {
    const firstOwnerResponse = await ownerAuth!.signUpOwner({
      name: 'First Owner',
      email: 'first-owner@example.com',
      password: 'password123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    const secondOwnerResponse = await ownerAuth!.signUpOwner({
      name: 'Second Owner',
      email: 'second-owner@example.com',
      password: 'password123',
      preferredLanguage: 'tr',
      defaultCurrency: 'TRY',
    });
    expect(firstOwnerResponse.status).toBe(200);
    expect(secondOwnerResponse.status).toBe(200);

    const updateResponse = await fetch(`${backend!.baseUrl}/owner/profile`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: toCookieHeader(getSetCookie(firstOwnerResponse.headers)),
      },
      body: JSON.stringify({
        preferredLanguage: 'ar',
        defaultCurrency: 'EUR',
      }),
    });

    expect(updateResponse.status).toBe(200);
    await expect(updateResponse.json()).resolves.toEqual({
      preferredLanguage: 'ar',
      defaultCurrency: 'EUR',
    });

    const firstOwnerSession = await ownerAuth!.getSession(firstOwnerResponse.headers);
    const secondOwnerSession = await ownerAuth!.getSession(secondOwnerResponse.headers);

    await expect(firstOwnerSession.json()).resolves.toMatchObject({
      authenticated: true,
      ownerProfile: {
        preferredLanguage: 'ar',
        defaultCurrency: 'EUR',
      },
    });
    await expect(secondOwnerSession.json()).resolves.toMatchObject({
      authenticated: true,
      ownerProfile: {
        preferredLanguage: 'tr',
        defaultCurrency: 'TRY',
      },
    });
  });

  it('rejects anonymous preference updates', async () => {
    const response = await fetch(`${backend!.baseUrl}/owner/profile`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        preferredLanguage: 'ar',
        defaultCurrency: 'EUR',
      }),
    });

    expect(response.status).toBe(401);
  });
});
