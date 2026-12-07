import {
  ownerPasswordRecoveryResponseSchema,
  type OwnerPasswordRecoveryRequest,
} from '@collectify/contracts';

import { fetchBackend } from '@/shared/api';

export async function requestOwnerPasswordRecovery(
  request: OwnerPasswordRecoveryRequest,
): Promise<void> {
  await fetchBackend({
    path: '/auth/request-password-reset',
    method: 'POST',
    body: request,
    responseSchema: ownerPasswordRecoveryResponseSchema,
    unexpectedMessage: 'Password recovery returned an unexpected response.',
  });
}
