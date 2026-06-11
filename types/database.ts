/**
 * Database schema types for the HL Sales & Receivables app.
 *
 * These mirror the SQL migration in `supabase/migrations/0001_initial_schema.sql`.
 * Money columns are stored as numeric in Postgres and surfaced here as `number`.
 */

export type ProductType = "LM" | "BR";
export type TransactionStatus = "Piutang" | "Lunas";
export type SettlementScope = "single" | "month";

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string;
          nama: string;
          bonus_threshold: number;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          bonus_threshold?: number;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [];
      };
      discount_steps: {
        Row: {
          id: string;
          customer_id: string;
          product_type: ProductType;
          step_order: number;
          percentage: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          product_type: ProductType;
          step_order: number;
          percentage: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["discount_steps"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "discount_steps_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          nama: string;
          harga_modal: number;
          harga_base: number;
          tipe: ProductType;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          harga_modal: number;
          harga_base: number;
          tipe: ProductType;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          nomor_bon: string;
          tanggal: string;
          customer_id: string;
          ongkir: number;
          deskripsi: string | null;
          is_bonus: boolean;
          status: TransactionStatus;
          payment_date: string | null;
          omzet: number;
          laba: number;
          amount_owed: number;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nomor_bon: string;
          tanggal?: string;
          customer_id: string;
          ongkir?: number;
          deskripsi?: string | null;
          is_bonus?: boolean;
          status?: TransactionStatus;
          payment_date?: string | null;
          omzet?: number;
          laba?: number;
          amount_owed?: number;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["transactions"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "transactions_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      transaction_items: {
        Row: {
          id: string;
          transaction_id: string;
          product_id: string | null;
          product_nama: string;
          product_tipe: ProductType;
          quantity: number;
          harga_base: number;
          harga_modal: number;
          discount_steps: number[];
          discounted_unit_price: number;
          is_bonus_line: boolean;
          line_omzet: number;
          line_laba: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          product_id?: string | null;
          product_nama: string;
          product_tipe: ProductType;
          quantity: number;
          harga_base: number;
          harga_modal: number;
          discount_steps?: number[];
          discounted_unit_price: number;
          is_bonus_line?: boolean;
          line_omzet?: number;
          line_laba?: number;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["transaction_items"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "transaction_items_transaction_id_fkey";
            columns: ["transaction_id"];
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transaction_items_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      bonus_grants: {
        Row: {
          id: string;
          customer_id: string;
          transaction_id: string | null;
          bonuses_count: number;
          threshold_snapshot: number;
          amount_consumed: number;
          granted_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          transaction_id?: string | null;
          bonuses_count: number;
          threshold_snapshot: number;
          amount_consumed: number;
          granted_at?: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["bonus_grants"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "bonus_grants_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bonus_grants_transaction_id_fkey";
            columns: ["transaction_id"];
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      settlements: {
        Row: {
          id: string;
          transaction_id: string;
          payment_date: string;
          scope: SettlementScope;
          created_at: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          payment_date: string;
          scope?: SettlementScope;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["settlements"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "settlements_transaction_id_fkey";
            columns: ["transaction_id"];
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}

// Convenience row aliases.
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type DiscountStep =
  Database["public"]["Tables"]["discount_steps"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Transaction =
  Database["public"]["Tables"]["transactions"]["Row"];
export type TransactionItem =
  Database["public"]["Tables"]["transaction_items"]["Row"];
export type BonusGrant = Database["public"]["Tables"]["bonus_grants"]["Row"];
export type Settlement = Database["public"]["Tables"]["settlements"]["Row"];
