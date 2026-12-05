import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../../database/database.module';
import { AuthModule } from '../../index';
import { OwnerProfileController } from './owner-profile.controller';
import { OwnerProfileService } from './owner-profile.service';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [OwnerProfileController],
  providers: [OwnerProfileService],
})
export class OwnerProfileModule {}
