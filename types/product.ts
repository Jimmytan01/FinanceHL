import type { Product, ProductType } from "@/types/database";

export interface ProductFormValues {
  nama: string;
  hargaModal: number;
  hargaBase: number;
  tipe: ProductType;
}

export type ProductMutationResult =
  | { success: true; message: string }
  | { success: false; error: string };

export type ActiveProduct = Product & {
  deleted_at: null;
};
