import { describe, expect, it } from "vitest";

import {
  applyCascadingDiscountRupiah,
  calculateTransactionTotals,
} from "./calculations";

describe("applyCascadingDiscountRupiah", () => {
  it("applies discounts sequentially instead of summing them", () => {
    expect(applyCascadingDiscountRupiah(1_000_000, [20, 20, 10])).toBe(
      576_000,
    );
  });
});

describe("calculateTransactionTotals", () => {
  it("calculates omzet, laba, and amount owed with ongkir excluded from profit", () => {
    const result = calculateTransactionTotals({
      ongkir: 25_000,
      isBonus: false,
      lines: [
        {
          productId: "product-1",
          productNama: "LM A",
          productTipe: "LM",
          quantity: 2,
          hargaBase: 1_000_000,
          hargaModal: 500_000,
          discountSteps: [20, 20, 10],
        },
      ],
    });

    expect(result.omzet).toBe(1_152_000);
    expect(result.laba).toBe(152_000);
    expect(result.amountOwed).toBe(1_177_000);
    expect(result.items[0]).toMatchObject({
      discountedUnitPrice: 576_000,
      lineOmzet: 1_152_000,
      lineLaba: 152_000,
    });
  });

  it("keeps bonus items free with no omzet or profit impact", () => {
    const result = calculateTransactionTotals({
      ongkir: 15_000,
      isBonus: true,
      lines: [
        {
          productId: "product-1",
          productNama: "BR Bonus",
          productTipe: "BR",
          quantity: 3,
          hargaBase: 100_000,
          hargaModal: 70_000,
          discountSteps: [10],
        },
      ],
    });

    expect(result.omzet).toBe(0);
    expect(result.laba).toBe(0);
    expect(result.amountOwed).toBe(15_000);
    expect(result.items[0]).toMatchObject({
      discountedUnitPrice: 0,
      lineOmzet: 0,
      lineLaba: 0,
      isBonusLine: true,
    });
  });
});
