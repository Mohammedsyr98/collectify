import { Module } from '@nestjs/common';

import { DatabaseModule } from './database/database.module';
import { CustomersModule } from './customers';
import { DebtsModule } from './debts';
import { HealthController } from './health.controller';
import { OwnerSignInModule } from './auth/owner/sign-in/owner-sign-in.module';
import { OwnerSignOutModule } from './auth/owner/sign-out/owner-sign-out.module';
import { OwnerSignUpModule } from './auth/owner/sign-up/owner-sign-up.module';
import { SessionModule } from './auth/owner/session/session.module';
import { OwnerProfileModule } from './auth/owner/profile/owner-profile.module';
import { PaymentsModule } from './payments';

@Module({
  imports: [
    DatabaseModule,
    CustomersModule,
    DebtsModule,
    OwnerSignInModule,
    OwnerSignOutModule,
    OwnerSignUpModule,
    OwnerProfileModule,
    SessionModule,
    PaymentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
