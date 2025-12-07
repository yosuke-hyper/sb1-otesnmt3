export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
export type RequestStatus = 'OPEN' | 'MATCHED' | 'CLOSED' | 'DRAFT';
export type MatchStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type AppointmentStatus = 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          auth_user_id: string | null;
          name: string | null;
          email: string;
          role: UserRole;
          phone: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      patient_profiles: {
        Row: {
          user_id: string;
          nickname: string | null;
          gender: string | null;
          birth_year: number | null;
          budget_min: number | null;
          budget_max: number | null;
          budget_priority: string | null;
          downtime_preference: string | null;
          past_procedures: any;
          revision_count: number;
          risk_level: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['patient_profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['patient_profiles']['Insert']>;
      };
      clinics: {
        Row: {
          id: string;
          owner_user_id: string;
          clinic_name: string;
          address: string | null;
          website_url: string | null;
          phone: string | null;
          verified_badge: boolean;
          rating_avg: number | null;
          rating_count: number;
          description: string | null;
          prefecture: string | null;
          city: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['clinics']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['clinics']['Insert']>;
      };
      clinic_photos: {
        Row: {
          id: string;
          clinic_id: string;
          storage_path: string;
          display_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['clinic_photos']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['clinic_photos']['Insert']>;
      };
      before_after_photos: {
        Row: {
          id: string;
          clinic_id: string;
          before_storage_path: string;
          after_storage_path: string;
          procedure_type: string;
          description: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['before_after_photos']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['before_after_photos']['Insert']>;
      };
      reviews: {
        Row: {
          id: string;
          clinic_id: string;
          match_id: string;
          patient_id: string;
          rating: number;
          comment: string | null;
          procedure_type: string | null;
          is_anonymous: boolean;
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['reviews']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>;
      };
      clinic_operating_hours: {
        Row: {
          id: string;
          clinic_id: string;
          day_of_week: number;
          open_time: string | null;
          close_time: string | null;
          is_closed: boolean;
        };
        Insert: Omit<Database['public']['Tables']['clinic_operating_hours']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['clinic_operating_hours']['Insert']>;
      };
      doctor_profiles: {
        Row: {
          user_id: string;
          clinic_id: string;
          title: string | null;
          biography: string | null;
          years_experience: number | null;
          profile_photo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['doctor_profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['doctor_profiles']['Insert']>;
      };
      consultation_requests: {
        Row: {
          id: string;
          patient_id: string;
          status: RequestStatus;
          concern_area: string | null;
          desired_procedure: string | null;
          description: string | null;
          budget_min: number | null;
          budget_max: number | null;
          budget_priority: string | null;
          downtime_pref: string | null;
          past_revision_count: number;
          triage_level: string | null;
          triage_score: number;
          system_tag: string | null;
          is_anonymized: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['consultation_requests']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['consultation_requests']['Insert']>;
      };
      request_photos: {
        Row: {
          id: string;
          request_id: string;
          view_type: string;
          storage_path: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['request_photos']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['request_photos']['Insert']>;
      };
      offers: {
        Row: {
          id: string;
          request_id: string;
          doctor_id: string;
          clinic_id: string;
          message: string;
          estimated_min: number | null;
          estimated_max: number | null;
          estimated_notes: string | null;
          status: OfferStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['offers']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['offers']['Insert']>;
      };
      matches: {
        Row: {
          id: string;
          offer_id: string;
          request_id: string;
          patient_id: string;
          doctor_id: string;
          clinic_id: string;
          status: MatchStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['matches']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['matches']['Insert']>;
      };
      messages: {
        Row: {
          id: string;
          match_id: string;
          sender_id: string;
          content: string;
          message_type: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
      };
      appointments: {
        Row: {
          id: string;
          match_id: string;
          start_at: string;
          end_at: string;
          status: AppointmentStatus;
          video_room_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['appointments']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['appointments']['Insert']>;
      };
      specialty_tags: {
        Row: {
          id: number;
          code: string;
          label_ja: string;
        };
        Insert: Omit<Database['public']['Tables']['specialty_tags']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['specialty_tags']['Insert']>;
      };
      clinic_verifications: {
        Row: {
          id: string;
          clinic_id: string;
          admin_id: string;
          status: string;
          comment: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['clinic_verifications']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['clinic_verifications']['Insert']>;
      };
    };
  };
}
