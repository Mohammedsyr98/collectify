import { Body, Controller, Patch } from '@nestjs/common';

import {
  updateOwnerProfileRequestSchema,
  type OwnerProfile,
  type UpdateOwnerProfileRequest,
} from '@collectify/contracts';

import { CurrentOwner, type AuthenticatedOwner } from '../../index';
import { ZodValidationPipe } from '../../../validation/zod-validation.pipe';
import { resolveOwnerProfileValidationMessage } from './owner-profile.errors';
import { OwnerProfileService } from './owner-profile.service';

const updateOwnerProfileValidationPipe = new ZodValidationPipe(
  updateOwnerProfileRequestSchema,
  { resolveIssueMessage: resolveOwnerProfileValidationMessage },
);

@Controller('owner')
export class OwnerProfileController {
  constructor(private readonly ownerProfileService: OwnerProfileService) {}

  @Patch('profile')
  updateOwnerProfile(
    @CurrentOwner() currentOwner: AuthenticatedOwner,
    @Body(updateOwnerProfileValidationPipe) request: UpdateOwnerProfileRequest,
  ): Promise<OwnerProfile> {
    return this.ownerProfileService.updateOwnerProfile(
      currentOwner.ownerProfile.id,
      request,
    );
  }
}
