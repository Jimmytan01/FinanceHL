import { describe, expect, it } from "vitest";

import { parseProductInput } from "./product";

describe("parseProductInput", () => {
  it("normalizes formatted Rupiah values and trims the product name", () => {
    const result = parseProductInput({
      nama: "  Produk LM A  ",
      hargaModal: "Rp 1.250.000",
      hargaBase: "Rp 1.500.000",
      tipe: "LM",
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data).toEqual({
      nama: "Produk LM A",
      hargaModal: 1250000,
      hargaBase: 1500000,
      tipe: "LM",
    });
  });

  it("rejects blank names, invalid product types, and negative prices", () => {
    const result = parseProductInput({
      nama: " ",
      hargaModal: "-1",
      hargaBase: "-2",
      tipe: "XX",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(result.error).toContain("Nama produk wajib diisi.");
    expect(result.error).toContain("Tipe produk harus LM atau BR.");
    expect(result.error).toContain("Harga modal tidak boleh kurang dari Rp 0.");
    expect(result.error).toContain("Harga base tidak boleh kurang dari Rp 0.");
  });
});
