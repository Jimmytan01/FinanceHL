import type { BonusEligibility } from "@/lib/finance/bonus";

export interface CustomerBonusSummary extends BonusEligibility {
  customerId: string;
  customerName: string;
}
