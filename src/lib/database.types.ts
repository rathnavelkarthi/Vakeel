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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      advocates: {
        Row: {
          active: boolean
          available_this_week: boolean
          bar_council_id: string
          bio: string
          city: string
          consultation_format: string
          courts: string[]
          created_at: string
          experience_years: number
          fee: string
          fee_amount: number
          id: string
          initials: string
          languages: string
          name: string
          next_available: string
          practice_area: string
          subtitle: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          available_this_week?: boolean
          bar_council_id?: string
          bio?: string
          city: string
          consultation_format?: string
          courts?: string[]
          created_at?: string
          experience_years?: number
          fee?: string
          fee_amount?: number
          id?: string
          initials: string
          languages?: string
          name: string
          next_available?: string
          practice_area: string
          subtitle?: string
        }
        Update: {
          active?: boolean
          available_this_week?: boolean
          bar_council_id?: string
          bio?: string
          city?: string
          consultation_format?: string
          courts?: string[]
          created_at?: string
          experience_years?: number
          fee?: string
          fee_amount?: number
          id?: string
          initials?: string
          languages?: string
          name?: string
          next_available?: string
          practice_area?: string
          subtitle?: string
        }
        Relationships: []
      }
      case_documents: {
        Row: {
          case_id: string
          content_preview: string | null
          created_at: string
          id: string
          meta: string
          name: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          content_preview?: string | null
          created_at?: string
          id?: string
          meta?: string
          name: string
        }
        Update: {
          case_id?: string
          content_preview?: string | null
          created_at?: string
          id?: string
          meta?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_messages: {
        Row: {
          case_id: string
          citations: string[]
          content: string
          created_at: string
          id: string
          is_initial_analysis: boolean
          kind: string
          model_used: string | null
          reaction: string | null
          request_id: string | null
          role: string
          timestamp_label: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          citations?: string[]
          content?: string
          created_at?: string
          id?: string
          is_initial_analysis?: boolean
          kind?: string
          model_used?: string | null
          reaction?: string | null
          request_id?: string | null
          role: string
          timestamp_label?: string
        }
        Update: {
          case_id?: string
          citations?: string[]
          content?: string
          created_at?: string
          id?: string
          is_initial_analysis?: boolean
          kind?: string
          model_used?: string | null
          reaction?: string | null
          request_id?: string | null
          role?: string
          timestamp_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_messages_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          amount_label: string
          city: string
          created_at: string
          forum: string
          id: string
          limitation: string
          location_label: string
          matter: string
          next_step: string
          overdue: string | null
          status: string
          strength_label: string
          strength_score: number
          title: string
          updated_at: string
          user_id: string
          what_they_see: string[]
        }
        ComputedFields: never
        Insert: {
          amount_label?: string
          city?: string
          created_at?: string
          forum?: string
          id?: string
          limitation?: string
          location_label?: string
          matter?: string
          next_step?: string
          overdue?: string | null
          status?: string
          strength_label?: string
          strength_score?: number
          title?: string
          updated_at?: string
          user_id: string
          what_they_see?: string[]
        }
        Update: {
          amount_label?: string
          city?: string
          created_at?: string
          forum?: string
          id?: string
          limitation?: string
          location_label?: string
          matter?: string
          next_step?: string
          overdue?: string | null
          status?: string
          strength_label?: string
          strength_score?: number
          title?: string
          updated_at?: string
          user_id?: string
          what_they_see?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyer_requests: {
        Row: {
          assigned_advocate_ids: string[]
          case_id: string | null
          case_title: string
          city: string
          created_at: string
          id: string
          matter: string
          message: string
          note: string | null
          routed_at: string | null
          status: string
          user_email: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          assigned_advocate_ids?: string[]
          case_id?: string | null
          case_title?: string
          city?: string
          created_at?: string
          id?: string
          matter?: string
          message?: string
          note?: string | null
          routed_at?: string | null
          status?: string
          user_email: string
          user_id: string
          user_name: string
        }
        Update: {
          assigned_advocate_ids?: string[]
          case_id?: string | null
          case_title?: string
          city?: string
          created_at?: string
          id?: string
          matter?: string
          message?: string
          note?: string | null
          routed_at?: string | null
          status?: string
          user_email?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lawyer_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string
          created_at: string
          email: string
          id: string
          language: string
          name: string
          plan: string
          purpose: string | null
          role: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          email: string
          id: string
          language?: string
          name?: string
          plan?: string
          purpose?: string | null
          role?: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          id?: string
          language?: string
          name?: string
          plan?: string
          purpose?: string | null
          role?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      owns_case: { Args: { p_case_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
