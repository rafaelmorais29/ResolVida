import { IsIn } from 'class-validator';
import { BILLING_CYCLES, type BillingCycleId, type PaidPlan } from '@resolvida/shared';

export class CheckoutDto {
  @IsIn(['PRO', 'ELITE'])
  plan!: PaidPlan;

  @IsIn([...BILLING_CYCLES])
  cycle!: BillingCycleId;
}
