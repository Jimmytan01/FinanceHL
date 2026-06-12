import { describe, expect, it } from "vitest";

import { calculateCustomerMonthlySummary } from "./customer-monthly";

describe("calculateCustomerMonthlySummary", () => {
  it("separates piutang, paid amount, paid omzet, laba, and LM/BR breakdown", () => {
    const result = calculateCustomerMonthlySummary([
      {
        id: "paid",
        status: "Lunas",
        isBonus: false,
        amountOwed: 1_150_000,
        omzet: 1_100_000,
        laba: 200_000,
        items: [
          { productTipe: "LM", lineOmzet: 600_000 },
          { productTipe: "BR", lineOmzet: 500_000 },
        ],
      },
      {
        id: "unpaid",
        status: "Piutang",
        isBonus: false,
        amountOwed: 750_000,
        omzet: 700_000,
        laba: 100_000,
        items: [{ productTipe: "LM", lineOmzet: 700_000 }],
      },
      {
        id: "bonus",
        status: "Lunas",
        isBonus: true,
        amountOwed: 25_000,
        omzet: 0,
        laba: 0,
        items: [{ productTipe: "BR", lineOmzet: 0 }],
      },
    ]);

    expect(result).toEqual({
      totalPiutang: 750_000,
      totalSudahDibayar: 1_175_000,
      totalOmzet: 1_100_000,
      totalLaba: 200_000,
      omzetLm: 600_000,
      omzetBr: 500_000,
      transactionCount: 3,
      piutangCount: 1,
      lunasCount: 2,
    });
  });
});
