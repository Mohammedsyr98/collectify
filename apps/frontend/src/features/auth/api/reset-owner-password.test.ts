import { afterEach, describe, expect, it, vi } from 'vitest';

import { getBackendUrl } from '@/shared/api';
import { resetOwnerPassword } from './reset-owner-password';

describe('owner password reset API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the token and new password without exposing provider details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: true }),
      }),
    );

    await expect(
      resetOwnerPassword({
        token: 'reset-token',
        newPassword: 'new-password-123',
      }),
    ).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledWith(
      `${getBackendUrl()}/auth/reset-password`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          token: 'reset-token',
          newPassword: 'new-password-123',
        }),
      },
    );
  });
});
