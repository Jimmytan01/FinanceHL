import type { ProductType, TransactionStatus } from "@/types/database";

export interface ReportItemInput {
  productTipe: ProductType;
  lineOmzet: number;
}

export interface ReportTransactionInput {
  id: string;
  customerId: string;
  customerName: string;
  status: TransactionStatus;
  isBonus: boolean;
  amountOwed: number;
  omzet: number;
  laba: number;
  items: ReportItemInput[];
}

export interface ReportTotals {
  totalOmzet: number;
  totalLaba: number;
  totalPiutang: number;
  totalSudahDibayar: number;
  omzetLm: number;
  omzetBr: number;
  transactionCount: number;
}

export interface CustomerReportTotals extends ReportTotals {
  customerId: string;
  customerName: string;
}

export interface ProductTypeReportTotals {
  productType: ProductType;
  omzet: number;
}

export interface ReportSummary {
  overall: ReportTotals;
  byCustomer: CustomerReportTotals[];
  byProductType: ProductTypeReportTotals[];
}

function emptyTotals(): ReportTotals {
  return {
    totalOmzet: 0,
    totalLaba: 0,
    totalPiutang: 0,
    totalSudahDibayar: 0,
    omzetLm: 0,
    omzetBr: 0,
    transactionCount: 0,
  };
}

function applyTransactionToTotals(
  totals: ReportTotals,
  transaction: ReportTransactionInput,
) {
  const isPaid = transaction.status === "Lunas";

  totals.transactionCount += 1;
  totals.totalPiutang += isPaid ? 0 : transaction.amountOwed;
  totals.totalSudahDibayar += isPaid ? transaction.amountOwed : 0;

  if (isPaid && !transaction.isBonus) {
    totals.totalOmzet += transaction.omzet;
    totals.totalLaba += transaction.laba;

    transaction.items.forEach((item) => {
      if (item.productTipe === "LM") {
        totals.omzetLm += item.lineOmzet;
      } else {
        totals.omzetBr += item.lineOmzet;
      }
    });
  }
}

export function calculateReportSummary(
  transactions: ReportTransactionInput[],
): ReportSummary {
  const overall = emptyTotals();
  const customerMap = new Map<string, CustomerReportTotals>();

  transactions.forEach((transaction) => {
    applyTransactionToTotals(overall, transaction);

    const existing = customerMap.get(transaction.customerId);
    const customerTotals =
      existing ??
      ({
        customerId: transaction.customerId,
        customerName: transaction.customerName,
        ...emptyTotals(),
      } satisfies CustomerReportTotals);

    applyTransactionToTotals(customerTotals, transaction);
    customerMap.set(transaction.customerId, customerTotals);
  });

  return {
    overall,
    byCustomer: Array.from(customerMap.values()).sort((a, b) =>
      a.customerName.localeCompare(b.customerName),
    ),
    byProductType: [
      { productType: "LM", omzet: overall.omzetLm },
      { productType: "BR", omzet: overall.omzetBr },
    ],
  };
}
