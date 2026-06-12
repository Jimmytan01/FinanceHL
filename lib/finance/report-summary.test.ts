import { describe, expect, it } from "vitest";

import { calculateReportSummary } from "./report-summary";

describe("calculateReportSummary", () => {
  it("aggregates cash-basis report totals and excludes bonus from revenue", () => {
    const result = calculateReportSummary([
      {
        id: "paid-a",
        customerId: "customer-a",
        customerName: "Customer A",
        status: "Lunas",
        isBonus: false,
        amountOwed: 1_100_000,
        omzet: 1_000_000,
        laba: 200_000,
        items: [
          { productTipe: "LM", lineOmzet: 600_000 },
          { productTipe: "BR", lineOmzet: 400_000 },
        ],
      },
      {
        id: "unpaid-a",
        customerId: "customer-a",
        customerName: "Customer A",
        status: "Piutang",
        isBonus: false,
        amountOwed: 550_000,
        omzet: 500_000,
        laba: 100_000,
        items: [{ productTipe: "LM", lineOmzet: 500_000 }],
      },
      {
        id: "bonus-b",
        customerId: "customer-b",
        customerName: "Customer B",
        status: "Lunas",
        isBonus: true,
        amountOwed: 25_000,
        omzet: 0,
        laba: 0,
        items: [{ productTipe: "BR", lineOmzet: 0 }],
      },
    ]);

    expect(result.overall).toEqual({
      totalOmzet: 1_000_000,
      totalLaba: 200_000,
      totalPiutang: 550_000,
      totalSudahDibayar: 1_125_000,
      omzetLm: 600_000,
      omzetBr: 400_000,
      transactionCount: 3,
    });
    expect(result.byCustomer).toEqual([
      {
        customerId: "customer-a",
        customerName: "Customer A",
        totalOmzet: 1_000_000,
        totalLaba: 200_000,
        totalPiutang: 550_000,
        totalSudahDibayar: 1_100_000,
        omzetLm: 600_000,
        omzetBr: 400_000,
        transactionCount: 2,
      },
      {
        customerId: "customer-b",
        customerName: "Customer B",
        totalOmzet: 0,
        totalLaba: 0,
        totalPiutang: 0,
        totalSudahDibayar: 25_000,
        omzetLm: 0,
        omzetBr: 0,
        transactionCount: 1,
      },
    ]);
    expect(result.byProductType).toEqual([
      { productType: "LM", omzet: 600_000 },
      { productType: "BR", omzet: 400_000 },
    ]);
  });
});
