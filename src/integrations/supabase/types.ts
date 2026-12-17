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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      beta_feedback: {
        Row: {
          created_at: string
          email: string | null
          id: string
          message: string
          page_path: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          message: string
          page_path?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          page_path?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      beta_invites: {
        Row: {
          created_at: string
          email: string
          id: string
          note: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          note?: string | null
          source?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          note?: string | null
          source?: string | null
        }
        Relationships: []
      }
      candles: {
        Row: {
          created_at: string
          id: string
          is_hidden: boolean
          lit_by: string | null
          lit_by_name: string | null
          memorial_id: string
          message: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          lit_by?: string | null
          lit_by_name?: string | null
          memorial_id: string
          message?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          lit_by?: string | null
          lit_by_name?: string | null
          memorial_id?: string
          message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candles_lit_by_fkey"
            columns: ["lit_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candles_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      consolation_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          keepsake_name: string | null
          message: string | null
          recipient_name: string | null
          sender_id: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          keepsake_name?: string | null
          message?: string | null
          recipient_name?: string | null
          sender_id?: string | null
          source: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          keepsake_name?: string | null
          message?: string | null
          recipient_name?: string | null
          sender_id?: string | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "consolation_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          author_id: string
          body: string
          created_at: string
          entry_at: string
          id: string
          kind: string
          memorial_id: string | null
          title: string | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          entry_at?: string
          id?: string
          kind?: string
          memorial_id?: string | null
          title?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          entry_at?: string
          id?: string
          kind?: string
          memorial_id?: string | null
          title?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_photos: {
        Row: {
          caption: string | null
          created_at: string
          entry_id: string
          id: string
          position: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          entry_id: string
          id?: string
          position?: number
          storage_path: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          entry_id?: string
          id?: string
          position?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_photos_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          item_name: string
          section: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          item_name: string
          section: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          item_name?: string
          section?: string
        }
        Relationships: []
      }
      memorial_claims: {
        Row: {
          claimant_id: string
          created_at: string
          id: string
          memorial_id: string
          message: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claimant_id: string
          created_at?: string
          id?: string
          memorial_id: string
          message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          claimant_id?: string
          created_at?: string
          id?: string
          memorial_id?: string
          message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "memorial_claims_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      memorial_flowers: {
        Row: {
          created_at: string
          flower: string
          id: string
          is_hidden: boolean
          left_by: string | null
          left_by_name: string | null
          memorial_id: string
          message: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flower?: string
          id?: string
          is_hidden?: boolean
          left_by?: string | null
          left_by_name?: string | null
          memorial_id: string
          message?: string | null
        }
        Update: {
          created_at?: string
          flower?: string
          id?: string
          is_hidden?: boolean
          left_by?: string | null
          left_by_name?: string | null
          memorial_id?: string
          message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memorial_flowers_left_by_fkey"
            columns: ["left_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memorial_flowers_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      memorial_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          memorial_id: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          memorial_id: string
          position?: number
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          memorial_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "memorial_photos_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      memorials: {
        Row: {
          approx_age: string | null
          birth_date: string | null
          breed: string | null
          created_at: string
          deleted_at: string | null
          epitaph: string | null
          hero_image_url: string | null
          id: string
          is_public: boolean
          location: string | null
          location_city: string | null
          nickname: string | null
          owner_id: string | null
          passing_date: string | null
          pet_name: string
          pronouns: string | null
          slug: string
          species: string
          story: string | null
          transform_style: string | null
          transformed_image_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approx_age?: string | null
          birth_date?: string | null
          breed?: string | null
          created_at?: string
          deleted_at?: string | null
          epitaph?: string | null
          hero_image_url?: string | null
          id?: string
          is_public?: boolean
          location?: string | null
          location_city?: string | null
          nickname?: string | null
          owner_id?: string | null
          passing_date?: string | null
          pet_name: string
          pronouns?: string | null
          slug: string
          species?: string
          story?: string | null
          transform_style?: string | null
          transformed_image_url?: string | null
          updated_at?: string
        }
        Update: {
          approx_age?: string | null
          birth_date?: string | null
          breed?: string | null
          created_at?: string
          deleted_at?: string | null
          epitaph?: string | null
          hero_image_url?: string | null
          id?: string
          is_public?: boolean
          location?: string | null
          location_city?: string | null
          nickname?: string | null
          owner_id?: string | null
          passing_date?: string | null
          pet_name?: string
          pronouns?: string | null
          slug?: string
          species?: string
          story?: string | null
          transform_style?: string | null
          transformed_image_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "memorials_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      memories: {
        Row: {
          content: string | null
          created_at: string
          id: string
          memory_date: string
          pet_id: string
          photo_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          memory_date?: string
          pet_id: string
          photo_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          memory_date?: string
          pet_id?: string
          photo_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memories_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_photos: {
        Row: {
          created_at: string
          id: string
          memory_id: string
          position: number
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          memory_id: string
          position?: number
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          memory_id?: string
          position?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_photos_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "memories"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_hidden: boolean
          memorial_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          memorial_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          memorial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          id: string
          memorial_id: string | null
          post_id: string | null
          preview: string | null
          read_at: string | null
          recipient_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          memorial_id?: string | null
          post_id?: string | null
          preview?: string | null
          read_at?: string | null
          recipient_id: string
          type: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          memorial_id?: string | null
          post_id?: string | null
          preview?: string | null
          read_at?: string | null
          recipient_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_records: {
        Row: {
          attachment_url: string | null
          created_at: string
          date: string
          id: string
          kind: string
          next_due_date: string | null
          notes: string | null
          pet_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          created_at?: string
          date?: string
          id?: string
          kind: string
          next_due_date?: string | null
          notes?: string | null
          pet_id: string
          title: string
          updated_at?: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          date?: string
          id?: string
          kind?: string
          next_due_date?: string | null
          notes?: string | null
          pet_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_records_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          adoption_date: string | null
          avatar_url: string | null
          birthdate: string | null
          breed: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          owner_id: string
          passing_date: string | null
          species: string
          story: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adoption_date?: string | null
          avatar_url?: string | null
          birthdate?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          owner_id: string
          passing_date?: string | null
          species?: string
          story?: string | null
          updated_at?: string
        }
        Update: {
          adoption_date?: string | null
          avatar_url?: string | null
          birthdate?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          owner_id?: string
          passing_date?: string | null
          species?: string
          story?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_hidden: boolean
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_images: {
        Row: {
          created_at: string
          id: string
          position: number
          post_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position?: number
          post_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          post_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_images_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          caption: string | null
          created_at: string
          id: string
          image_url: string | null
          is_hidden: boolean
          memorial_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          memorial_id?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          memorial_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          is_admin: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          is_admin?: boolean
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_admin?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          client_hash: string
          created_at: string
          id: number
          scope_id: string | null
        }
        ComputedFields: never
        Insert: {
          bucket: string
          client_hash: string
          created_at?: string
          id?: number
          scope_id?: string | null
        }
        Update: {
          bucket?: string
          client_hash?: string
          created_at?: string
          id?: number
          scope_id?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          reason: string | null
          reporter_id: string | null
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          reason?: string | null
          reporter_id?: string | null
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          reason?: string | null
          reporter_id?: string | null
        }
        Relationships: []
      }
      saved_keepsakes: {
        Row: {
          created_at: string
          id: string
          item_key: string
          item_name: string
          section: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_key: string
          item_name: string
          section: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_key?: string
          item_name?: string
          section?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_keepsakes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      browse_memorial_archive: {
        Args: {
          _from?: string
          _max_lamps?: number
          _min_lamps?: number
          _name?: string
          _page?: number
          _sort?: string
          _species?: string
          _to?: string
        }
        Returns: Json
      }
      delete_user_account: {
        Args: { _purge_memorials?: boolean; _user_id: string }
        Returns: undefined
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      review_memorial_claim: {
        Args: { _approve: boolean; _claim_id: string }
        Returns: undefined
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
