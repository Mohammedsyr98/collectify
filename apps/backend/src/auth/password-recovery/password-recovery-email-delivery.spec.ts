import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Database } from '../../database/database.service';
import { BrevoPasswordRecoveryEmailDelivery } from './password-recovery-email-delivery';

function createDatabase(language: 'en' | 'tr' | 'ar' | undefined): Database {
  return {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () =>
            language ? [{ preferredLanguage: language }] : [],
        }),
      }),
    }),
  } as unknown as Database;
}

describe('BrevoPasswordRecoveryEmailDelivery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the reset link using the owner language and configured sender', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const delivery = new BrevoPasswordRecoveryEmailDelivery(
      createDatabase('tr'),
      {
        apiKey: 'brevo-secret',
        senderEmail: 'noreply@example.com',
        senderName: 'Collectify',
      },
      { warn: vi.fn() },
    );

    await delivery.sendResetLink({
      ownerId: 'owner-123',
      email: 'owner@example.com',
      url: 'https://backend.example/api/auth/reset-password/token',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(request.method).toBe('POST');
    expect(new Headers(request.headers).get('api-key')).toBe('brevo-secret');
    expect(request.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(request.body))).toEqual({
      sender: { email: 'noreply@example.com', name: 'Collectify' },
      to: [{ email: 'owner@example.com' }],
      subject: 'Collectify şifrenizi sıfırlayın',
      textContent: expect.stringContaining(
        'https://backend.example/api/auth/reset-password/token',
      ),
    });
    expect(JSON.parse(String(request.body)).textContent).toContain('bir saat');
  });

  it('uses English when the owner profile has no saved language', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const delivery = new BrevoPasswordRecoveryEmailDelivery(
      createDatabase(undefined),
      {
        apiKey: 'brevo-secret',
        senderEmail: 'noreply@example.com',
        senderName: 'Collectify',
      },
      { warn: vi.fn() },
    );

    await delivery.sendResetLink({
      ownerId: 'owner-without-profile',
      email: 'owner@example.com',
      url: 'https://backend.example/reset-password/token',
    });

    const [, request] = fetchMock.mock.calls[0]!;
    const body = JSON.parse(String(request?.body)) as {
      subject: string;
      textContent: string;
    };
    expect(body.subject).toBe('Reset your Collectify password');
    expect(body.textContent).toContain('This link expires in one hour.');
  });

  it('logs a generic warning and resolves when Brevo delivery fails', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(
      new Error(
        'failed for owner@example.com at https://private.example/token using brevo-secret',
      ),
    );
    const warn = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const delivery = new BrevoPasswordRecoveryEmailDelivery(
      createDatabase('en'),
      {
        apiKey: 'brevo-secret',
        senderEmail: 'noreply@example.com',
        senderName: 'Collectify',
      },
      { warn },
    );

    await expect(
      delivery.sendResetLink({
        ownerId: 'owner-123',
        email: 'owner@example.com',
        url: 'https://private.example/token',
      }),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'Password recovery email delivery failed.',
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain('owner@example.com');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('private.example');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('brevo-secret');
  });

  it('logs a generic warning and resolves when Brevo rejects the request', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 503 }));
    const warn = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const delivery = new BrevoPasswordRecoveryEmailDelivery(
      createDatabase('en'),
      {
        apiKey: 'brevo-secret',
        senderEmail: 'noreply@example.com',
        senderName: 'Collectify',
      },
      { warn },
    );

    await expect(
      delivery.sendResetLink({
        ownerId: 'owner-123',
        email: 'owner@example.com',
        url: 'https://private.example/token',
      }),
    ).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledWith(
      'Password recovery email delivery failed.',
    );
  });
});
