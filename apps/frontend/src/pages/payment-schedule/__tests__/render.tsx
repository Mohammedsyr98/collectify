import type { ReactElement } from 'react';

import { renderWithAppProviders as renderWithSharedProviders } from '@/shared/test';
export { RouterLocationProbe } from '@/shared/test';

export function renderWithAppProviders(
  ui: ReactElement,
  options?: Parameters<typeof renderWithSharedProviders>[1],
) {
  return renderWithSharedProviders(ui, options);
}
