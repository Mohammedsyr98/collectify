import { Module } from '@nestjs/common';

import { AuthModule } from '../auth';
import { DatabaseModule } from '../database/database.module';
import { PaymentHistoryService } from './payment-history.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentTargetsController } from './payment-targets.controller';
import { PaymentTargetsService } from './payment-targets.service';
import { PaymentScheduleController } from './payment-schedule.controller';
import { PaymentScheduleService } from './payment-schedule.service';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [
    PaymentsController,
    PaymentTargetsController,
    PaymentScheduleController,
  ],
  providers: [
    PaymentHistoryService,
    PaymentsService,
    PaymentTargetsService,
    PaymentScheduleService,
  ],
})
export class PaymentsModule {}
