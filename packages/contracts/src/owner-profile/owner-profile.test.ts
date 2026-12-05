import { describe, expect, it } from 'vitest';

import {
  currencySchema,
  ownerLanguageSchema,
  updateOwnerProfileRequestSchema,
} from './owner-profile.js';

describe('owner profile contracts', () => {
  it('limits setup enums to supported owner profile values', () => {
    expect(ownerLanguageSchema.options).toEqual(['en', 'tr', 'ar']);
    expect(currencySchema.options).toEqual(['TRY', 'USD', 'EUR']);
  });

  it('accepts only supported language and currency values for preference updates', () => {
    expect(
      updateOwnerProfileRequestSchema.safeParse({
        preferredLanguage: 'ar',
        defaultCurrency: 'EUR',
      }).success,
    ).toBe(true);
    expect(
      updateOwnerProfileRequestSchema.safeParse({
        preferredLanguage: 'fr',
        defaultCurrency: 'EUR',
      }).success,
    ).toBe(false);
    expect(
      updateOwnerProfileRequestSchema.safeParse({
        preferredLanguage: 'ar',
        defaultCurrency: 'GBP',
      }).success,
    ).toBe(false);
  });
});
