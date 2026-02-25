export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          user_id: string | null;
          role: "viewer";
          invited_at: string;
          joined_at: string | null;
          invite_token: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          email: string;
          user_id?: string | null;
          role?: "viewer";
          invited_at?: string;
          joined_at?: string | null;
          invite_token?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          email?: string;
          user_id?: string | null;
          role?: "viewer";
          invited_at?: string;
          joined_at?: string | null;
          invite_token?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      venues: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          created_at: string;
          archived: boolean;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          created_at?: string;
          archived?: boolean;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          created_at?: string;
          archived?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "venues_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_services: {
        Row: {
          id: string;
          venue_id: string;
          name: string;
          archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          venue_id: string;
          name: string;
          archived?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          venue_id?: string;
          name?: string;
          archived?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_services_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      service_rates: {
        Row: {
          id: string;
          service_id: string;
          rate: number;
          effective_from: string;
          effective_to: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          service_id: string;
          rate: number;
          effective_from: string;
          effective_to?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          service_id?: string;
          rate?: number;
          effective_from?: string;
          effective_to?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_rates_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "venue_services";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_fixed_rates: {
        Row: {
          id: string;
          venue_id: string;
          amount: number;
          effective_from: string;
          effective_to: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          venue_id: string;
          amount: number;
          effective_from: string;
          effective_to?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          venue_id?: string;
          amount?: number;
          effective_from?: string;
          effective_to?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_fixed_rates_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      months: {
        Row: {
          id: string;
          workspace_id: string;
          year: number;
          month: number;
          fun_budget: number;
          bank_transfer: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          year: number;
          month: number;
          fun_budget?: number;
          bank_transfer?: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          year?: number;
          month?: number;
          fun_budget?: number;
          bank_transfer?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "months_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      income_entries: {
        Row: {
          id: string;
          month_id: string;
          venue_id: string;
          service_id: string | null;
          service_name: string;
          num_visits: number;
          applied_rate: number;
          subtotal: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          month_id: string;
          venue_id: string;
          service_id?: string | null;
          service_name: string;
          num_visits: number;
          applied_rate: number;
          subtotal?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          month_id?: string;
          venue_id?: string;
          service_id?: string | null;
          service_name?: string;
          num_visits?: number;
          applied_rate?: number;
          subtotal?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "income_entries_month_id_fkey";
            columns: ["month_id"];
            isOneToOne: false;
            referencedRelation: "months";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "income_entries_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "income_entries_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "venue_services";
            referencedColumns: ["id"];
          },
        ];
      };
      fixed_expenses: {
        Row: {
          id: string;
          month_id: string;
          name: string;
          amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          month_id: string;
          name: string;
          amount: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          month_id?: string;
          name?: string;
          amount?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fixed_expenses_month_id_fkey";
            columns: ["month_id"];
            isOneToOne: false;
            referencedRelation: "months";
            referencedColumns: ["id"];
          },
        ];
      };
      annual_expenses: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          amount: number;
          monthly_quota: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          amount: number;
          monthly_quota?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          amount?: number;
          monthly_quota?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "annual_expenses_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      expense_templates: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          default_amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          default_amount: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          default_amount?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expense_templates_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      monthly_summaries: {
        Row: {
          month_id: string;
          workspace_id: string;
          year: number;
          month: number;
          gross_income: number;
          tax_amount: number;
          total_fixed_expenses: number;
          total_annual_quota: number;
          fun_budget: number;
          bank_transfer: number;
          net_available: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      user_has_workspace_access: {
        Args: { ws_id: string };
        Returns: boolean;
      };
      user_is_workspace_owner: {
        Args: { ws_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
