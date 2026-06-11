import type { ProductType } from "@/types/database";

export const PRODUCT_TYPES = ["LM", "BR"] as const satisfies readonly ProductType[];

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  LM: "LM",
  BR: "BR",
};
