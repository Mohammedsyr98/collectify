import type { OwnerProfile } from '@collectify/contracts';

import { OwnerPreferencesForm } from '@/features/owner-preferences';

export function SettingsPage({ ownerProfile }: { ownerProfile: OwnerProfile }) {
  return (
    <main className="min-h-screen flex-1 overflow-y-auto bg-background p-6 text-foreground max-[640px]:p-4">
      <OwnerPreferencesForm ownerProfile={ownerProfile} />
    </main>
  );
}
