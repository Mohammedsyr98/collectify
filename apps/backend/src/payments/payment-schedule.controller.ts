import { Controller, Get, Query } from '@nestjs/common';
import {
  paymentScheduleQuerySchema,
  type PaymentScheduleListResponse,
  type PaymentScheduleQuery,
} from '@collectify/contracts';

import { CurrentOwner, type AuthenticatedOwner } from '../auth';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';
import { PaymentScheduleService } from './payment-schedule.service';

const paymentScheduleQueryValidationPipe = new ZodValidationPipe(
  paymentScheduleQuerySchema,
);

@Controller('payment-schedule')
export class PaymentScheduleController {
  constructor(private readonly paymentScheduleService: PaymentScheduleService) {}

  @Get()
  listPaymentSchedule(
    @CurrentOwner() currentOwner: AuthenticatedOwner,
    @Query(paymentScheduleQueryValidationPipe) query: PaymentScheduleQuery,
  ): Promise<PaymentScheduleListResponse> {
    return this.paymentScheduleService.listPaymentSchedule(currentOwner, query);
  }
}
