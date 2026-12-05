import {
  updateOwnerProfileResponseSchema,
  type UpdateOwnerProfileRequest,
  type UpdateOwnerProfileResponse,
} from '@collectify/contracts';

import { fetchBackend } from '@/shared/api';

export async function updateOwnerProfile(
  request: UpdateOwnerProfileRequest,
): Promise<UpdateOwnerProfileResponse> {
  return fetchBackend({
    path: '/owner/profile',
    method: 'PATCH',
    body: request,
    responseSchema: updateOwnerProfileResponseSchema,
    unexpectedMessage: 'Owner profile update returned an unexpected response.',
  });
}
