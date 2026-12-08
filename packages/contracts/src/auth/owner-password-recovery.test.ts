import { describe, expect, it } from 'vitest';

import { authValidationCode } from './validation-codes.js';
import {
  ownerPasswordPolicy,
  ownerPasswordRecoveryRequestSchema,
  ownerPasswordRecoveryResponseSchema,
  ownerPasswordResetRequestSchema,
  ownerPasswordResetResponseSchema,
} from './owner-password-recovery.js';

describe('owner password recovery contracts', () => {
  it('normalizes recovery email addresses and accepts absolute reset destinations', () => {
    expect(
      ownerPasswordRecoveryRequestSchema.parse({
        email: ' Owner@Example.com ',
        redirectTo: 'https://collectify.example/reset-password',
      }),
    ).toEqual({
      email: 'owner@example.com',
      redirectTo: 'https://collectify.example/reset-password',
    });
  });

  it('accepts reset passwords only within the shared password limits', () => {
    const validRequest = {
      token: 'reset-token',
      newPassword: 'a'.repeat(ownerPasswordPolicy.minLength),
    };

    expect(ownerPasswordResetRequestSchema.safeParse(validRequest).success).toBe(true);
    const tooShort = ownerPasswordResetRequestSchema.safeParse({
      ...validRequest,
      newPassword: 'a'.repeat(ownerPasswordPolicy.minLength - 1),
    });
    expect(tooShort.success).toBe(false);
    if (!tooShort.success) {
      expect(tooShort.error.issues[0]?.message).toBe(
        authValidationCode.authSignUpPasswordLength,
      );
    }

    const tooLong = ownerPasswordResetRequestSchema.safeParse({
      ...validRequest,
      newPassword: 'a'.repeat(ownerPasswordPolicy.maxLength + 1),
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      expect(tooLong.error.issues[0]?.message).toBe(
        authValidationCode.authSignUpPasswordLength,
      );
    }
  });

  it('validates the success response shapes returned by Better Auth', () => {
    expect(
      ownerPasswordRecoveryResponseSchema.safeParse({
        status: true,
        message: 'If this email exists in our system, check your email for the reset link',
      }).success,
    ).toBe(true);
    expect(ownerPasswordResetResponseSchema.safeParse({ status: true }).success).toBe(true);
  });
});
