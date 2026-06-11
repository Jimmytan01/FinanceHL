import type {
  Customer,
  ProductType,
  Transaction,
  TransactionItem,
  TransactionStatus,
} from "@/types/database";

export interface TransactionLineFormValues {
  productId: string;
  quantity: number;
}

export interface TransactionFormValues {
  nomorBon: string;
  tanggal: string;
  customerId: string;
  ongkir: number;
  status: TransactionStatus;
  paymentDate: string | null;
  deskripsi: string | null;
  isBonus: boolean;
  lines: TransactionLineFormValues[];
}

export type TransactionMutationResult =
  | { success: true; message: string; transactionId: string }
  | { success: false; error: string };

export interface ProductSelectionOption {
  id: string;
  nama: string;
  tipe: ProductType;
  hargaBase: number;
}

export interface CustomerSelectionOption {
  id: string;
  nama: string;
  lmDiscounts: number[];
  brDiscounts: number[];
}

export interface TransactionWithCustomer extends Transaction {
  customers: Pick<Customer, "id" | "nama"> | null;
}

export interface TransactionDetail extends TransactionWithCustomer {
  transaction_items: TransactionItem[];
}
