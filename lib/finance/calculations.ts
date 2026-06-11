import type { ProductType } from "@/types/database";

export interface TransactionCalculationLineInput {
  productId: string;
  productNama: string;
  productTipe: ProductType;
  quantity: number;
  hargaBase: number;
  hargaModal: number;
  discountSteps: number[];
}

export interface TransactionCalculationInput {
  ongkir: number;
  isBonus: boolean;
  lines: TransactionCalculationLineInput[];
}

export interface CalculatedTransactionItem {
  productId: string;
  productNama: string;
  productTipe: ProductType;
  quantity: number;
  hargaBase: number;
  hargaModal: number;
  discountSteps: number[];
  discountedUnitPrice: number;
  isBonusLine: boolean;
  lineOmzet: number;
  lineLaba: number;
}

export interface CalculatedTransactionTotals {
  omzet: number;
  laba: number;
  amountOwed: number;
  items: CalculatedTransactionItem[];
}

function toBasisPoints(percentage: number): number {
  return Math.round(percentage * 100);
}

export function applyCascadingDiscountRupiah(
  basePrice: number,
  discounts: number[],
): number {
  return discounts.reduce((currentPrice, discount) => {
    const multiplierBasisPoints = 10_000 - toBasisPoints(discount);
    return Math.round((currentPrice * multiplierBasisPoints) / 10_000);
  }, basePrice);
}

export function calculateTransactionTotals(
  input: TransactionCalculationInput,
): CalculatedTransactionTotals {
  const items = input.lines.map((line) => {
    const discountedUnitPrice = input.isBonus
      ? 0
      : applyCascadingDiscountRupiah(line.hargaBase, line.discountSteps);
    const lineOmzet = input.isBonus ? 0 : discountedUnitPrice * line.quantity;
    const lineLaba = input.isBonus
      ? 0
      : (discountedUnitPrice - line.hargaModal) * line.quantity;

    return {
      productId: line.productId,
      productNama: line.productNama,
      productTipe: line.productTipe,
      quantity: line.quantity,
      hargaBase: line.hargaBase,
      hargaModal: line.hargaModal,
      discountSteps: line.discountSteps,
      discountedUnitPrice,
      isBonusLine: input.isBonus,
      lineOmzet,
      lineLaba,
    };
  });

  const omzet = items.reduce((sum, item) => sum + item.lineOmzet, 0);
  const laba = items.reduce((sum, item) => sum + item.lineLaba, 0);

  return {
    omzet,
    laba,
    amountOwed: omzet + input.ongkir,
    items,
  };
}
