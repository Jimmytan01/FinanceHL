import type { ProductType } from "@/types/database";
import type { TransactionStatus } from "@/types/database";

export const PRODUCT_TYPES = ["LM", "BR"] as const satisfies readonly ProductType[];

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  LM: "LM",
  BR: "BR",
};

export const TRANSACTION_STATUSES = [
  "Piutang",
  "Lunas",
] as const satisfies readonly TransactionStatus[];

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  Piutang: "Piutang",
  Lunas: "Lunas",
};
