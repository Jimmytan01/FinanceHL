import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { NextRequest } from "next/server";

import {
  calculateReportSummary,
  type ReportSummary,
  type ReportTransactionInput,
} from "@/lib/finance/report-summary";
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
  title: { fontSize: 18, fontWeight: 700, marginBottom: 6 },
  subtitle: { fontSize: 11, color: "#475569", marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: 700, marginTop: 14, marginBottom: 8 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 6,
  },
  header: { backgroundColor: "#f1f5f9", fontWeight: 700 },
  label: { width: "35%" },
  amount: { width: "65%", textAlign: "right" },
  customer: { width: "28%" },
  col: { width: "18%", textAlign: "right" },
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

function toReportInput(
  transactions: TransactionDetail[],
): ReportTransactionInput[] {
  return transactions.map((transaction) => ({
    id: transaction.id,
    customerId: transaction.customer_id,
    customerName: transaction.customers?.nama ?? "Customer tidak ditemukan",
    status: transaction.status,
    isBonus: transaction.is_bonus,
    amountOwed: transaction.amount_owed,
    omzet: transaction.omzet,
    laba: transaction.laba,
    items: transaction.transaction_items.map((item) => ({
      productTipe: item.product_tipe,
      lineOmzet: item.line_omzet,
    })),
  }));
}

function ReportsPdf({
  month,
  year,
  summary,
}: {
  month: number;
  year: number;
  summary: ReportSummary;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Laporan HL</Text>
        <Text style={styles.subtitle}>
          Bulan {MONTHS[month - 1]} {year}
        </Text>

        <Text style={styles.sectionTitle}>Ringkasan</Text>
        {[
          ["Total Omzet", summary.overall.totalOmzet],
          ["Total Laba", summary.overall.totalLaba],
          ["Total Piutang", summary.overall.totalPiutang],
          ["Sudah Dibayar", summary.overall.totalSudahDibayar],
          ["Omzet LM", summary.overall.omzetLm],
          ["Omzet BR", summary.overall.omzetBr],
        ].map(([label, value]) => (
          <View key={String(label)} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.amount}>{formatRupiah(Number(value))}</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Per Customer</Text>
        <View style={[styles.row, styles.header]}>
          <Text style={styles.customer}>Customer</Text>
          <Text style={styles.col}>Omzet</Text>
          <Text style={styles.col}>Laba</Text>
          <Text style={styles.col}>Piutang</Text>
          <Text style={styles.col}>Dibayar</Text>
        </View>
        {summary.byCustomer.map((customer) => (
          <View key={customer.customerId} style={styles.row}>
            <Text style={styles.customer}>{customer.customerName}</Text>
            <Text style={styles.col}>{formatRupiah(customer.totalOmzet)}</Text>
            <Text style={styles.col}>{formatRupiah(customer.totalLaba)}</Text>
            <Text style={styles.col}>{formatRupiah(customer.totalPiutang)}</Text>
            <Text style={styles.col}>
              {formatRupiah(customer.totalSudahDibayar)}
            </Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const month = normalizeMonth(searchParams.get("month"));
  const year = normalizeYear(searchParams.get("year"));
  const { start, end } = monthRange(year, month);
  const supabase = createClient();

  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
    )
    .gte("tanggal", start)
    .lte("tanggal", end)
    .is("deleted_at", null)
    .order("tanggal", { ascending: true });

  if (error) {
    return new Response("PDF laporan belum bisa dibuat.", { status: 500 });
  }

  const summary = calculateReportSummary(
    toReportInput((data ?? []) as TransactionDetail[]),
  );
  const buffer = await renderToBuffer(
    <ReportsPdf month={month} year={year} summary={summary} />,
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="laporan-${year}-${String(
        month,
      ).padStart(2, "0")}.pdf"`,
    },
  });
}
