import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type {
  OwnerProfile,
  UpdateOwnerProfileRequest,
} from '@collectify/contracts';

import { DatabaseService } from '../../../database/database.service';
import { ownerProfiles } from '../../../database/schema';
import { ownerProfileMissingException } from '../context/owner-context.errors';

@Injectable()
export class OwnerProfileService {
  constructor(private readonly databaseService: DatabaseService) {}

  async updateOwnerProfile(
    ownerProfileId: string,
    request: UpdateOwnerProfileRequest,
  ): Promise<OwnerProfile> {
    const [updatedProfile] = await this.databaseService.db
      .update(ownerProfiles)
      .set({
        preferredLanguage: request.preferredLanguage,
        defaultCurrency: request.defaultCurrency,
        updatedAt: new Date(),
      })
      .where(eq(ownerProfiles.id, ownerProfileId))
      .returning({
        preferredLanguage: ownerProfiles.preferredLanguage,
        defaultCurrency: ownerProfiles.defaultCurrency,
      });

    if (!updatedProfile) {
      throw ownerProfileMissingException();
    }

    return updatedProfile;
  }
}
