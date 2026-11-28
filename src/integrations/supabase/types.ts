export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      certification_criteria: {
        Row: {
          category: Database["public"]["Enums"]["cable_category"]
          created_at: string
          id: string
          max_insertion_loss_db: number | null
          max_length_m: number | null
          min_next_db: number | null
          notes: string | null
          require_wiremap_ok: boolean
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["cable_category"]
          created_at?: string
          id?: string
          max_insertion_loss_db?: number | null
          max_length_m?: number | null
          min_next_db?: number | null
          notes?: string | null
          require_wiremap_ok?: boolean
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["cable_category"]
          created_at?: string
          id?: string
          max_insertion_loss_db?: number | null
          max_length_m?: number | null
          min_next_db?: number | null
          notes?: string | null
          require_wiremap_ok?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      certifications: {
        Row: {
          cable_category: Database["public"]["Enums"]["cable_category"] | null
          created_at: string
          failed_criteria: string[]
          id: string
          insertion_loss_db: number | null
          link_length_m: number | null
          next_db: number | null
          notes: string | null
          point_id: string
          result: Database["public"]["Enums"]["cert_result"]
          technician: string | null
          tested_at: string
          updated_at: string
          wiremap_ok: boolean | null
        }
        Insert: {
          cable_category?: Database["public"]["Enums"]["cable_category"] | null
          created_at?: string
          failed_criteria?: string[]
          id?: string
          insertion_loss_db?: number | null
          link_length_m?: number | null
          next_db?: number | null
          notes?: string | null
          point_id: string
          result?: Database["public"]["Enums"]["cert_result"]
          technician?: string | null
          tested_at?: string
          updated_at?: string
          wiremap_ok?: boolean | null
        }
        Update: {
          cable_category?: Database["public"]["Enums"]["cable_category"] | null
          created_at?: string
          failed_criteria?: string[]
          id?: string
          insertion_loss_db?: number | null
          link_length_m?: number | null
          next_db?: number | null
          notes?: string | null
          point_id?: string
          result?: Database["public"]["Enums"]["cert_result"]
          technician?: string | null
          tested_at?: string
          updated_at?: string
          wiremap_ok?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "certifications_point_id_fkey"
            columns: ["point_id"]
            isOneToOne: false
            referencedRelation: "network_points"
            referencedColumns: ["id"]
          },
        ]
      }
      network_points: {
        Row: {
          cable_category: Database["public"]["Enums"]["cable_category"]
          code: string
          created_at: string
          description: string | null
          id: string
          is_demo: boolean
          notes: string | null
          patch_panel_id: string | null
          patch_panel_port: number | null
          rack_id: string | null
          sector_id: string | null
          switch_id: string | null
          switch_port: number | null
          updated_at: string
        }
        Insert: {
          cable_category?: Database["public"]["Enums"]["cable_category"]
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          notes?: string | null
          patch_panel_id?: string | null
          patch_panel_port?: number | null
          rack_id?: string | null
          sector_id?: string | null
          switch_id?: string | null
          switch_port?: number | null
          updated_at?: string
        }
        Update: {
          cable_category?: Database["public"]["Enums"]["cable_category"]
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          notes?: string | null
          patch_panel_id?: string | null
          patch_panel_port?: number | null
          rack_id?: string | null
          sector_id?: string | null
          switch_id?: string | null
          switch_port?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "network_points_patch_panel_id_fkey"
            columns: ["patch_panel_id"]
            isOneToOne: false
            referencedRelation: "patch_panels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "network_points_rack_id_fkey"
            columns: ["rack_id"]
            isOneToOne: false
            referencedRelation: "racks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "network_points_sector_id_fkey"
            columns: ["sector_id"]
            isOneToOne: false
            referencedRelation: "sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "network_points_switch_id_fkey"
            columns: ["switch_id"]
            isOneToOne: false
            referencedRelation: "switches"
            referencedColumns: ["id"]
          },
        ]
      }
      patch_panels: {
        Row: {
          category: Database["public"]["Enums"]["cable_category"] | null
          code: string
          created_at: string
          id: string
          name: string | null
          notes: string | null
          port_count: number
          rack_id: string | null
          reserved_ports: number[]
          updated_at: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["cable_category"] | null
          code: string
          created_at?: string
          id?: string
          name?: string | null
          notes?: string | null
          port_count?: number
          rack_id?: string | null
          reserved_ports?: number[]
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["cable_category"] | null
          code?: string
          created_at?: string
          id?: string
          name?: string | null
          notes?: string | null
          port_count?: number
          rack_id?: string | null
          reserved_ports?: number[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patch_panels_rack_id_fkey"
            columns: ["rack_id"]
            isOneToOne: false
            referencedRelation: "racks"
            referencedColumns: ["id"]
          },
        ]
      }
      racks: {
        Row: {
          code: string
          created_at: string
          id: string
          location: string | null
          name: string
          notes: string | null
          size_u: number | null
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          size_u?: number | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          size_u?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      sectors: {
        Row: {
          block: string | null
          code: string
          created_at: string
          floor: string | null
          id: string
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          block?: string | null
          code: string
          created_at?: string
          floor?: string | null
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          block?: string | null
          code?: string
          created_at?: string
          floor?: string | null
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      switches: {
        Row: {
          code: string
          created_at: string
          id: string
          management_ip: string | null
          model: string | null
          notes: string | null
          port_count: number
          rack_id: string | null
          reserved_ports: number[]
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          management_ip?: string | null
          model?: string | null
          notes?: string | null
          port_count?: number
          rack_id?: string | null
          reserved_ports?: number[]
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          management_ip?: string | null
          model?: string | null
          notes?: string | null
          port_count?: number
          rack_id?: string | null
          reserved_ports?: number[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "switches_rack_id_fkey"
            columns: ["rack_id"]
            isOneToOne: false
            referencedRelation: "racks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      cable_category:
        | "CAT5e"
        | "CAT6"
        | "CAT6A"
        | "CAT7"
        | "FIBRA_OM3"
        | "FIBRA_OM4"
      cert_result: "PASS" | "FAIL" | "PENDENTE"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      cable_category: [
        "CAT5e",
        "CAT6",
        "CAT6A",
        "CAT7",
        "FIBRA_OM3",
        "FIBRA_OM4",
      ],
      cert_result: ["PASS", "FAIL", "PENDENTE"],
    },
  },
} as const
