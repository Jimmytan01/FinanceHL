import type { Customer, DiscountStep, ProductType } from "@/types/database";

export interface CustomerDiscountInput {
  percentage: number;
}

export interface CustomerFormValues {
  nama: string;
  bonusThreshold: number;
  lmDiscounts: CustomerDiscountInput[];
  brDiscounts: CustomerDiscountInput[];
}

export interface CustomerWithDiscounts extends Customer {
  discount_steps: DiscountStep[];
}

export type CustomerMutationResult =
  | { success: true; message: string }
  | { success: false; error: string };

export interface OrderedDiscountStep {
  product_type: ProductType;
  step_order: number;
  percentage: number;
}
