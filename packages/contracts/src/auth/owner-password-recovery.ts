import { z } from 'zod';

import { authValidationCode } from './validation-codes.js';

export const ownerPasswordPolicy = {
  minLength: 8,
  maxLength: 128,
} as const;

export const ownerPasswordRecoveryRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email(authValidationCode.authEmailInvalid)
    .transform((email) => email.toLowerCase()),
  redirectTo: z.string().url(),
});

export const ownerPasswordRecoveryResponseSchema = z.object({
  status: z.literal(true),
  message: z.string().min(1),
});

export const ownerPasswordResetRequestSchema = z.object({
  token: z.string().min(1),
  newPassword: z
    .string()
    .min(ownerPasswordPolicy.minLength, authValidationCode.authSignUpPasswordLength)
    .max(ownerPasswordPolicy.maxLength, authValidationCode.authSignUpPasswordLength),
});

export const ownerPasswordResetResponseSchema = z.object({
  status: z.literal(true),
});

export type OwnerPasswordRecoveryRequest = z.infer<
  typeof ownerPasswordRecoveryRequestSchema
>;
export type OwnerPasswordRecoveryResponse = z.infer<
  typeof ownerPasswordRecoveryResponseSchema
>;
export type OwnerPasswordResetRequest = z.infer<
  typeof ownerPasswordResetRequestSchema
>;
export type OwnerPasswordResetResponse = z.infer<
  typeof ownerPasswordResetResponseSchema
>;
