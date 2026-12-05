import { authValidationCode } from '@collectify/contracts';

const ownerProfileValidationMessages = {
  [authValidationCode.authDefaultCurrencyUnsupported]: 'Choose TRY, USD, or EUR.',
  [authValidationCode.authPreferredLanguageUnsupported]:
    'Choose English, Turkish, or Arabic.',
} as const;

export function resolveOwnerProfileValidationMessage(message: string): string {
  if (Object.hasOwn(ownerProfileValidationMessages, message)) {
    return ownerProfileValidationMessages[
      message as keyof typeof ownerProfileValidationMessages
    ];
  }

  return message;
}
