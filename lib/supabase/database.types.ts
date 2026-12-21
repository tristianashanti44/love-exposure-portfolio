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
  public: {
    Tables: {
      about_content: {
        Row: { stage: string; profile: Json; portrait_media_id: string | null }
        Insert: { stage: string; profile: Json; portrait_media_id?: string | null }
        Update: { stage?: string; profile?: Json; portrait_media_id?: string | null }
        Relationships: []
      }
      admin_profiles: {
        Row: {
          active: boolean
          avatar_path: string | null
          created_at: string
          display_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar_path?: string | null
          created_at?: string
          display_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          background_local_path: string | null
          background_media_id: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          project_url: string | null
          publication_status: string
          rollover_local_path: string | null
          rollover_media_id: string | null
          slug: string
          thumbnail_local_path: string | null
          thumbnail_media_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          background_local_path?: string | null
          background_media_id?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          project_url?: string | null
          publication_status?: string
          rollover_local_path?: string | null
          rollover_media_id?: string | null
          slug: string
          thumbnail_local_path?: string | null
          thumbnail_media_id?: string | null
          updated_at?: string
        }
        Update: {
          background_local_path?: string | null
          background_media_id?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          project_url?: string | null
          publication_status?: string
          rollover_local_path?: string | null
          rollover_media_id?: string | null
          slug?: string
          thumbnail_local_path?: string | null
          thumbnail_media_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_rollover_media_id_fkey"
            columns: ["rollover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_rollover_media_id_fkey"
            columns: ["rollover_media_id"]
            isOneToOne: false
            referencedRelation: "public_media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_thumbnail_media_id_fkey"
            columns: ["thumbnail_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_thumbnail_media_id_fkey"
            columns: ["thumbnail_media_id"]
            isOneToOne: false
            referencedRelation: "public_media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      homepage_settings: {
        Row: {
          cta_label: string | null
          cta_url: string | null
          description: string | null
          hero_local_path: string | null
          hero_media_id: string | null
          hero_visible: boolean
          id: number
          title: string
          updated_at: string
          works_heading: string
          works_visible: boolean
        }
        ComputedFields: never
        Insert: {
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          hero_local_path?: string | null
          hero_media_id?: string | null
          hero_visible?: boolean
          id?: number
          title?: string
          updated_at?: string
          works_heading?: string
          works_visible?: boolean
        }
        Update: {
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          hero_local_path?: string | null
          hero_media_id?: string | null
          hero_visible?: boolean
          id?: number
          title?: string
          updated_at?: string
          works_heading?: string
          works_visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "homepage_settings_hero_media_id_fkey"
            columns: ["hero_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homepage_settings_hero_media_id_fkey"
            columns: ["hero_media_id"]
            isOneToOne: false
            referencedRelation: "public_media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt_text: string | null
          bucket_id: string
          byte_size: number
          created_at: string
          created_by: string | null
          height: number | null
          id: string
          lifecycle_state: string
          mime_type: string
          object_path: string
          original_filename: string
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          bucket_id: string
          byte_size: number
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          lifecycle_state?: string
          mime_type: string
          object_path: string
          original_filename: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          bucket_id?: string
          byte_size?: number
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          lifecycle_state?: string
          mime_type?: string
          object_path?: string
          original_filename?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          category_id: string
          contribution: string | null
          created_at: string
          credits: string | null
          description: string | null
          display_order: number
          id: string
          publication_status: string
          title: string
          updated_at: string
          year: number | null
          youtube_url: string
          youtube_video_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          contribution?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          display_order?: number
          id?: string
          publication_status?: string
          title: string
          updated_at?: string
          year?: number | null
          youtube_url: string
          youtube_video_id: string
        }
        Update: {
          category_id?: string
          contribution?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          display_order?: number
          id?: string
          publication_status?: string
          title?: string
          updated_at?: string
          year?: number | null
          youtube_url?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "public_categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_categories: {
        Row: {
          background_local_path: string | null
          background_media_id: string | null
          description: string | null
          display_order: number | null
          id: string | null
          name: string | null
          project_url: string | null
          rollover_local_path: string | null
          rollover_media_alt_text: string | null
          rollover_media_height: number | null
          rollover_media_id: string | null
          rollover_media_kind: string | null
          rollover_media_mime_type: string | null
          rollover_media_width: number | null
          slug: string | null
          thumbnail_local_path: string | null
          thumbnail_media_alt_text: string | null
          thumbnail_media_height: number | null
          thumbnail_media_id: string | null
          thumbnail_media_kind: string | null
          thumbnail_media_mime_type: string | null
          thumbnail_media_width: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "categories_rollover_media_id_fkey"
            columns: ["rollover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_rollover_media_id_fkey"
            columns: ["rollover_media_id"]
            isOneToOne: false
            referencedRelation: "public_media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_thumbnail_media_id_fkey"
            columns: ["thumbnail_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_thumbnail_media_id_fkey"
            columns: ["thumbnail_media_id"]
            isOneToOne: false
            referencedRelation: "public_media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      public_homepage: {
        Row: {
          cta_label: string | null
          cta_url: string | null
          description: string | null
          hero_local_path: string | null
          hero_media_alt_text: string | null
          hero_media_height: number | null
          hero_media_id: string | null
          hero_media_kind: string | null
          hero_media_mime_type: string | null
          hero_media_width: number | null
          hero_visible: boolean | null
          id: number | null
          title: string | null
          works_heading: string | null
          works_visible: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      public_media_assets: {
        Row: {
          alt_text: string | null
          height: number | null
          id: string | null
          mime_type: string | null
          width: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      append_category: {
        Args: {
          p_description?: string
          p_name: string
          p_project_url?: string
          p_publication_status?: string
          p_rollover_local_path?: string
          p_rollover_media_id?: string
          p_slug: string
          p_thumbnail_local_path?: string
          p_thumbnail_media_id?: string
        }
        Returns: string
      }
      append_category_with_background: {
        Args: {
          p_background_local_path?: string
          p_background_media_id?: string
          p_description?: string
          p_name: string
          p_project_url?: string
          p_publication_status?: string
          p_rollover_local_path?: string
          p_rollover_media_id?: string
          p_slug: string
          p_thumbnail_local_path?: string
          p_thumbnail_media_id?: string
        }
        Returns: string
      }
      delete_category: {
        Args: { p_category_id: string; p_confirmation: string }
        Returns: string
      }
      finalize_media_upload: {
        Args: { p_height?: number; p_media_id: string; p_width?: number }
        Returns: undefined
      }
      finish_media_cleanup: {
        Args: { p_media_id: string; p_storage_deleted: boolean }
        Returns: undefined
      }
      move_category: {
        Args: { p_category_id: string; p_direction: string }
        Returns: boolean
      }
      reserve_media_cleanup: {
        Args: { p_media_id: string }
        Returns: undefined
      }
      reorder_categories: {
        Args: { p_original: string[]; p_ordered: string[] }
        Returns: boolean
      }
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
  public: {
    Enums: {},
  },
} as const

