import {
  ownerPasswordResetResponseSchema,
  type OwnerPasswordResetRequest,
} from '@collectify/contracts';

import { fetchBackend } from '@/shared/api';

export async function resetOwnerPassword(
  request: OwnerPasswordResetRequest,
): Promise<void> {
  await fetchBackend({
    path: '/auth/reset-password',
    method: 'POST',
    body: request,
    responseSchema: ownerPasswordResetResponseSchema,
    unexpectedMessage: 'Password reset returned an unexpected response.',
  });
}
