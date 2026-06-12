import type { ProductType, TransactionStatus } from "@/types/database";

export interface CustomerMonthlyItemInput {
  productTipe: ProductType;
  lineOmzet: number;
}

export interface CustomerMonthlyTransactionInput {
  id: string;
  status: TransactionStatus;
  isBonus: boolean;
  amountOwed: number;
  omzet: number;
  laba: number;
  items: CustomerMonthlyItemInput[];
}

export interface CustomerMonthlySummary {
  totalPiutang: number;
  totalSudahDibayar: number;
  totalOmzet: number;
  totalLaba: number;
  omzetLm: number;
  omzetBr: number;
  transactionCount: number;
  piutangCount: number;
  lunasCount: number;
}

export function calculateCustomerMonthlySummary(
  transactions: CustomerMonthlyTransactionInput[],
): CustomerMonthlySummary {
  return transactions.reduce<CustomerMonthlySummary>(
    (summary, transaction) => {
      const isPaid = transaction.status === "Lunas";

      summary.transactionCount += 1;
      summary.piutangCount += transaction.status === "Piutang" ? 1 : 0;
      summary.lunasCount += isPaid ? 1 : 0;
      summary.totalPiutang += isPaid ? 0 : transaction.amountOwed;
      summary.totalSudahDibayar += isPaid ? transaction.amountOwed : 0;

      if (isPaid && !transaction.isBonus) {
        summary.totalOmzet += transaction.omzet;
        summary.totalLaba += transaction.laba;

        transaction.items.forEach((item) => {
          if (item.productTipe === "LM") {
            summary.omzetLm += item.lineOmzet;
          } else {
            summary.omzetBr += item.lineOmzet;
          }
        });
      }

      return summary;
    },
    {
      totalPiutang: 0,
      totalSudahDibayar: 0,
      totalOmzet: 0,
      totalLaba: 0,
      omzetLm: 0,
      omzetBr: 0,
      transactionCount: 0,
      piutangCount: 0,
      lunasCount: 0,
    },
  );
}
