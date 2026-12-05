import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { UpdateOwnerProfileRequest } from '@collectify/contracts';

import { customerCache } from '@/entities/customer';
import { sessionCache } from '@/entities/session';
import { useLocalization } from '@/shared/localization';

import { updateOwnerProfile } from '../api/update-owner-profile';

export function useOwnerProfileUpdater() {
  const queryClient = useQueryClient();
  const { setLocale } = useLocalization();

  const mutation = useMutation({
    mutationFn: async (request: UpdateOwnerProfileRequest) => {
      const updatedProfile = await updateOwnerProfile(request);
      const currentSession = sessionCache.get(queryClient);

      await setLocale(updatedProfile.preferredLanguage);

      if (currentSession?.authenticated && currentSession.ownerProfile) {
        sessionCache.setCurrent(queryClient, {
          ...currentSession,
          ownerProfile: updatedProfile,
        });

        if (
          currentSession.ownerProfile.defaultCurrency !==
          updatedProfile.defaultCurrency
        ) {
          void customerCache.invalidateAll(queryClient);
        }
      }

      return updatedProfile;
    },
  });

  return {
    isUpdating: mutation.isPending,
    updateOwnerProfile: mutation.mutateAsync,
  };
}
