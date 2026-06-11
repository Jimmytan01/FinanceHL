import { describe, expect, it } from "vitest";

import { parseTransactionInput } from "./transaction";

describe("parseTransactionInput", () => {
  it("normalizes transaction form input", () => {
    const result = parseTransactionInput({
      nomorBon: " BON-001 ",
      tanggal: "2026-06-11",
      customerId: "customer-1",
      ongkir: "Rp 25.000",
      status: "Piutang",
      paymentDate: "",
      deskripsi: "  catatan  ",
      isBonus: false,
      lines: [{ productId: "product-1", quantity: "2" }],
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data).toEqual({
      nomorBon: "BON-001",
      tanggal: "2026-06-11",
      customerId: "customer-1",
      ongkir: 25000,
      status: "Piutang",
      paymentDate: null,
      deskripsi: "catatan",
      isBonus: false,
      lines: [{ productId: "product-1", quantity: 2 }],
    });
  });

  it("requires payment date for paid transactions and at least one item", () => {
    const result = parseTransactionInput({
      nomorBon: "",
      tanggal: "",
      customerId: "",
      ongkir: "0",
      status: "Lunas",
      paymentDate: "",
      deskripsi: "",
      isBonus: false,
      lines: [],
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(result.error).toContain("Nomor bon wajib diisi.");
    expect(result.error).toContain("Tanggal bon wajib diisi.");
    expect(result.error).toContain("Customer wajib dipilih.");
    expect(result.error).toContain("Tanggal bayar wajib diisi jika status Lunas.");
    expect(result.error).toContain("Minimal tambah 1 barang.");
  });
});
