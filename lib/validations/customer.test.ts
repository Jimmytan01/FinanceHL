import { describe, expect, it } from "vitest";

import { parseCustomerInput } from "./customer";

describe("parseCustomerInput", () => {
  it("normalizes a customer with formatted bonus threshold and ordered LM/BR discounts", () => {
    const result = parseCustomerInput({
      nama: "  Toko Sumber Rejeki  ",
      bonusThreshold: "Rp 12.500.000",
      lmDiscounts: [{ percentage: "20" }, { percentage: "10,5" }],
      brDiscounts: [{ percentage: 5 }],
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data).toEqual({
      nama: "Toko Sumber Rejeki",
      bonusThreshold: 12500000,
      lmDiscounts: [{ percentage: 20 }, { percentage: 10.5 }],
      brDiscounts: [{ percentage: 5 }],
    });
  });

  it("rejects blank names and discounts above 100 percent", () => {
    const result = parseCustomerInput({
      nama: " ",
      bonusThreshold: "0",
      lmDiscounts: [{ percentage: 101 }],
      brDiscounts: [],
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(result.error).toContain("Nama customer wajib diisi.");
    expect(result.error).toContain("Diskon tidak boleh lebih dari 100%.");
  });
});
