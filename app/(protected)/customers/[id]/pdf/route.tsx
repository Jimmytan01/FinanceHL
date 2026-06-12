import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";

import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionDetail } from "@/types/transaction";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 11,
    color: "#475569",
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 6,
  },
  header: {
    backgroundColor: "#f1f5f9",
    fontWeight: 700,
  },
  colBon: { width: "20%" },
  colDate: { width: "18%" },
  colStatus: { width: "14%" },
  colAmount: { width: "24%", textAlign: "right" },
  colOmzet: { width: "24%", textAlign: "right" },
  total: {
    marginTop: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#94a3b8",
    fontSize: 12,
    fontWeight: 700,
    textAlign: "right",
  },
});

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function normalizeMonth(value: string | null): number {
  const month = Number(value);
  return Number.isInteger(month) && month >= 1 && month <= 12
    ? month
    : new Date().getMonth() + 1;
}

function normalizeYear(value: string | null): number {
  const year = Number(value);
  return Number.isInteger(year) && year >= 2000 && year <= 2100
    ? year
    : new Date().getFullYear();
}

function monthRange(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(year, month, 0));
  const end = `${year}-${String(month).padStart(2, "0")}-${String(
    endDate.getUTCDate(),
  ).padStart(2, "0")}`;

  return { start, end };
}

function PdfDocument({
  customerName,
  month,
  year,
  type,
  transactions,
}: {
  customerName: string;
  month: number;
  year: number;
  type: "piutang" | "transactions";
  transactions: TransactionDetail[];
}) {
  const rows =
    type === "piutang"
      ? transactions.filter((transaction) => transaction.status === "Piutang")
      : transactions;
  const totalAmount = rows.reduce(
    (sum, transaction) => sum + transaction.amount_owed,
    0,
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>
          {type === "piutang" ? "Daftar Piutang" : "Daftar Bon"} - {customerName}
        </Text>
        <Text style={styles.subtitle}>
          Bulan {MONTHS[month - 1]} {year}
        </Text>

        <View style={[styles.row, styles.header]}>
          <Text style={styles.colBon}>Nomor Bon</Text>
          <Text style={styles.colDate}>Tanggal</Text>
          <Text style={styles.colStatus}>Status</Text>
          <Text style={styles.colAmount}>Total Ditagih</Text>
          <Text style={styles.colOmzet}>Omzet</Text>
        </View>

        {rows.map((transaction) => (
          <View key={transaction.id} style={styles.row}>
            <Text style={styles.colBon}>{transaction.nomor_bon}</Text>
            <Text style={styles.colDate}>{transaction.tanggal}</Text>
            <Text style={styles.colStatus}>{transaction.status}</Text>
            <Text style={styles.colAmount}>
              {formatRupiah(transaction.amount_owed)}
            </Text>
            <Text style={styles.colOmzet}>{formatRupiah(transaction.omzet)}</Text>
          </View>
        ))}

        <Text style={styles.total}>Total: {formatRupiah(totalAmount)}</Text>
      </Page>
    </Document>
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const searchParams = request.nextUrl.searchParams;
  const month = normalizeMonth(searchParams.get("month"));
  const year = normalizeYear(searchParams.get("year"));
  const type =
    searchParams.get("type") === "transactions" ? "transactions" : "piutang";
  const { start, end } = monthRange(year, month);
  const supabase = createClient();

  const [{ data: customer, error: customerError }, { data, error }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("id,nama")
        .eq("id", params.id)
        .is("deleted_at", null)
        .single(),
      supabase
        .from("transactions")
        .select(
          "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
        )
        .eq("customer_id", params.id)
        .gte("tanggal", start)
        .lte("tanggal", end)
        .is("deleted_at", null)
        .order("tanggal", { ascending: true }),
    ]);

  if (customerError || !customer) {
    notFound();
  }

  if (error) {
    return new Response("PDF belum bisa dibuat.", { status: 500 });
  }

  const buffer = await renderToBuffer(
    <PdfDocument
      customerName={customer.nama}
      month={month}
      year={year}
      type={type}
      transactions={(data ?? []) as TransactionDetail[]}
    />,
  );

  const filename = `${type}-${customer.nama}-${year}-${String(month).padStart(
    2,
    "0",
  )}.pdf`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
