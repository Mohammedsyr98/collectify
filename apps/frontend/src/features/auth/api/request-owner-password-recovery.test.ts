import { afterEach, describe, expect, it, vi } from 'vitest';

import { getBackendUrl } from '@/shared/api';
import { requestOwnerPasswordRecovery } from './request-owner-password-recovery';

describe('owner password recovery API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the reset request and hides the provider response message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: true,
          message: 'Provider-specific response text.',
        }),
      }),
    );

    await expect(
      requestOwnerPasswordRecovery({
        email: 'owner@example.com',
        redirectTo: 'https://collectify.example/reset-password',
      }),
    ).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledWith(
      `${getBackendUrl()}/auth/request-password-reset`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'owner@example.com',
          redirectTo: 'https://collectify.example/reset-password',
        }),
      },
    );
  });
});
