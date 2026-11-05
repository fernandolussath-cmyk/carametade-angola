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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      boosts: {
        Row: {
          expires_at: string
          id: string
          payment_provider: string | null
          payment_ref: string | null
          price_kz: number
          starts_at: string
          status: Database["public"]["Enums"]["boost_status"]
          user_id: string
        }
        Insert: {
          expires_at: string
          id?: string
          payment_provider?: string | null
          payment_ref?: string | null
          price_kz?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["boost_status"]
          user_id: string
        }
        Update: {
          expires_at?: string
          id?: string
          payment_provider?: string | null
          payment_ref?: string | null
          price_kz?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["boost_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boosts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          match_id: string | null
          user_a: string
          user_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          match_id?: string | null
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          match_id?: string | null
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          post_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          post_type: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          post_type?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          post_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      interests: {
        Row: {
          category: string | null
          id: number
          is_active: boolean
          label: string
        }
        Insert: {
          category?: string | null
          id?: never
          is_active?: boolean
          label: string
        }
        Update: {
          category?: string | null
          id?: never
          is_active?: boolean
          label?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          liker_id: string
          target_id: string
          type: Database["public"]["Enums"]["like_type"]
        }
        Insert: {
          created_at?: string
          id?: string
          liker_id: string
          target_id: string
          type: Database["public"]["Enums"]["like_type"]
        }
        Update: {
          created_at?: string
          id?: string
          liker_id?: string
          target_id?: string
          type?: Database["public"]["Enums"]["like_type"]
        }
        Relationships: [
          {
            foreignKeyName: "likes_liker_id_fkey"
            columns: ["liker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      municipalities: {
        Row: {
          id: number
          is_capital: boolean
          lat: number | null
          lng: number | null
          name: string
          province: string
        }
        Insert: {
          id?: never
          is_capital?: boolean
          lat?: number | null
          lng?: number | null
          name: string
          province: string
        }
        Update: {
          id?: never
          is_capital?: boolean
          lat?: number | null
          lng?: number | null
          name?: string
          province?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          data: Json | null
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          created_at: string
          id: string
          position: number
          profile_id: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          position?: number
          profile_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          profile_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "photos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      preferences: {
        Row: {
          genders: Database["public"]["Enums"]["gender"][]
          looking_for: Database["public"]["Enums"]["relationship_type"][]
          max_age: number
          max_distance_km: number | null
          min_age: number
          provinces: string[]
          user_id: string
        }
        Insert: {
          genders?: Database["public"]["Enums"]["gender"][]
          looking_for?: Database["public"]["Enums"]["relationship_type"][]
          max_age?: number
          max_distance_km?: number | null
          min_age?: number
          provinces?: string[]
          user_id: string
        }
        Update: {
          genders?: Database["public"]["Enums"]["gender"][]
          looking_for?: Database["public"]["Enums"]["relationship_type"][]
          max_age?: number
          max_distance_km?: number | null
          min_age?: number
          provinces?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          avatar_url: string | null
          bio: string | null
          birth_date: string
          created_at: string
          gender: Database["public"]["Enums"]["gender"]
          hide_distance: boolean
          id: string
          interests: string[]
          is_private: boolean
          is_test_data: boolean
          is_verified: boolean
          last_active_at: string
          looking_for: Database["public"]["Enums"]["relationship_type"] | null
          municipality: string
          name: string
          phone: string | null
          phone_verified: boolean
          province: string
          updated_at: string
        }
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          avatar_url?: string | null
          bio?: string | null
          birth_date: string
          created_at?: string
          gender: Database["public"]["Enums"]["gender"]
          hide_distance?: boolean
          id: string
          interests?: string[]
          is_private?: boolean
          is_test_data?: boolean
          is_verified?: boolean
          last_active_at?: string
          looking_for?: Database["public"]["Enums"]["relationship_type"] | null
          municipality: string
          name: string
          phone?: string | null
          phone_verified?: boolean
          province: string
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string
          created_at?: string
          gender?: Database["public"]["Enums"]["gender"]
          hide_distance?: boolean
          id?: string
          interests?: string[]
          is_private?: boolean
          is_test_data?: boolean
          is_verified?: boolean
          last_active_at?: string
          looking_for?: Database["public"]["Enums"]["relationship_type"] | null
          municipality?: string
          name?: string
          phone?: string | null
          phone_verified?: boolean
          province?: string
          updated_at?: string
        }
        Relationships: []
      }
      proximity_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          responded_at: string | null
          sender_id: string
          status: Database["public"]["Enums"]["proximity_status"]
          target_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          responded_at?: string | null
          sender_id: string
          status?: Database["public"]["Enums"]["proximity_status"]
          target_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          responded_at?: string | null
          sender_id?: string
          status?: Database["public"]["Enums"]["proximity_status"]
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proximity_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proximity_messages_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          resolution_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          code: Database["public"]["Enums"]["plan_code"]
          description: string | null
          features: Json
          is_active: boolean
          name: string
          price_kz: number
        }
        Insert: {
          code: Database["public"]["Enums"]["plan_code"]
          description?: string | null
          features?: Json
          is_active?: boolean
          name: string
          price_kz: number
        }
        Update: {
          code?: Database["public"]["Enums"]["plan_code"]
          description?: string | null
          features?: Json
          is_active?: boolean
          name?: string
          price_kz?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          granted_by: string | null
          id: string
          payment_provider: string | null
          payment_ref: string | null
          plan_code: Database["public"]["Enums"]["plan_code"]
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          payment_provider?: string | null
          payment_ref?: string | null
          plan_code: Database["public"]["Enums"]["plan_code"]
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          payment_provider?: string | null
          payment_ref?: string | null
          plan_code?: Database["public"]["Enums"]["plan_code"]
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      super_likes: {
        Row: {
          created_at: string
          id: string
          sender_id: string
          target_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sender_id: string
          target_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sender_id?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "super_likes_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "super_likes_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          document_url: string | null
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          status: Database["public"]["Enums"]["verification_status"]
          submitted_at: string
          type: Database["public"]["Enums"]["verification_type"]
          user_id: string
        }
        Insert: {
          document_url?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_at?: string
          type: Database["public"]["Enums"]["verification_type"]
          user_id: string
        }
        Update: {
          document_url?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_at?: string
          type?: Database["public"]["Enums"]["verification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_user_id_fkey"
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
      current_plan: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["plan_code"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      account_status: "active" | "suspended" | "banned"
      boost_status: "active" | "expired"
      gender: "feminino" | "masculino" | "outro"
      like_type: "like" | "pass"
      notification_type:
        | "curtida"
        | "match"
        | "mensagem"
        | "mensagem_aproximacao"
        | "super_like"
        | "verificacao"
        | "assinatura"
        | "boost"
        | "seguranca"
        | "administrativo"
      plan_code: "gratuito" | "pro" | "pro_plus"
      proximity_status: "pendente" | "curtida" | "ignorada" | "respondida"
      relationship_type:
        | "relacao_seriosa"
        | "amizade"
        | "conviver"
        | "algo_informal"
        | "nao_sei"
      report_reason:
        | "perfil_falso"
        | "fraude"
        | "assedio"
        | "spam"
        | "conteudo_inadequado"
        | "tentativa_golpe"
        | "comportamento_abusivo"
        | "outro"
      report_status: "pendente" | "em_analise" | "resolvida" | "dispensada"
      subscription_status: "active" | "expired" | "pending_payment" | "manual"
      user_role: "admin" | "moderador"
      verification_status: "pendente" | "aprovada" | "rejeitada"
      verification_type: "identidade" | "fotografia"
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
      account_status: ["active", "suspended", "banned"],
      boost_status: ["active", "expired"],
      gender: ["feminino", "masculino", "outro"],
      like_type: ["like", "pass"],
      notification_type: [
        "curtida",
        "match",
        "mensagem",
        "mensagem_aproximacao",
        "super_like",
        "verificacao",
        "assinatura",
        "boost",
        "seguranca",
        "administrativo",
      ],
      plan_code: ["gratuito", "pro", "pro_plus"],
      proximity_status: ["pendente", "curtida", "ignorada", "respondida"],
      relationship_type: [
        "relacao_seriosa",
        "amizade",
        "conviver",
        "algo_informal",
        "nao_sei",
      ],
      report_reason: [
        "perfil_falso",
        "fraude",
        "assedio",
        "spam",
        "conteudo_inadequado",
        "tentativa_golpe",
        "comportamento_abusivo",
        "outro",
      ],
      report_status: ["pendente", "em_analise", "resolvida", "dispensada"],
      subscription_status: ["active", "expired", "pending_payment", "manual"],
      user_role: ["admin", "moderador"],
      verification_status: ["pendente", "aprovada", "rejeitada"],
      verification_type: ["identidade", "fotografia"],
    },
  },
} as const
