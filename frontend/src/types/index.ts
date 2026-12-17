export type LanguageCode = "pa" | "hi" | "en";

export interface User {
  id: number;
  full_name: string;
  phone?: string | null;
  email?: string | null;
  district?: string | null;
  village?: string | null;
  preferred_language: LanguageCode;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  user: User;
}

export interface Crop {
  id: number;
  slug: string;
  name_en: string;
  name_pa: string;
  name_hi: string;
  scientific_name: string;
  season: string;
  description_en: string;
  description_pa: string;
  description_hi: string;
}

export interface DiseaseTreatment {
  id: number;
  category: "treatment" | "prevention" | "precaution" | string;
  step_order: number;
  content_en: string;
  content_pa: string;
  content_hi: string;
  requires_expert_consultation: boolean;
  source_reference: string;
}

export interface Disease {
  id: number;
  crop_id: number;
  crop_slug: string;
  crop_name_en: string;
  crop_name_pa: string;
  crop_name_hi: string;
  slug: string;
  model_label: string;
  is_healthy: boolean;
  severity_level: string;
  pathogen_name: string;
  name_en: string;
  name_pa: string;
  name_hi: string;
  symptoms_en: string;
  symptoms_pa: string;
  symptoms_hi: string;
  causes_en: string;
  causes_pa: string;
  causes_hi: string;
  environmental_conditions_en: string;
  environmental_conditions_pa: string;
  environmental_conditions_hi: string;
  reference_sources: string;
  treatments: DiseaseTreatment[];
  localized_explanation?: string | null;
}

export interface PredictionCandidate {
  label: string;
  crop: string;
  disease_slug: string;
  display_name: string;
  confidence: number;
  is_healthy: boolean;
}

export interface Diagnosis {
  id: number | string;
  user_id?: number;
  crop_id?: number | null;
  disease_id?: number | null;
  image_url: string;
  predicted_label?: string | null;
  confidence_score: number;
  is_confident: boolean;
  is_healthy: boolean;
  inference_mode: "online" | "offline_local" | "offline_synced" | string;
  language: LanguageCode | string;
  summary_text?: string | null;
  low_confidence_message?: string | null;
  top_predictions: PredictionCandidate[];
  disease?: Disease | null;
  created_at: string;
  pending_sync?: boolean;
}

export interface DashboardStats {
  total_diagnoses: number;
  healthy_count: number;
  diseased_count: number;
  uncertain_count: number;
  frequent_diseases: {
    disease_slug: string;
    name_en: string;
    name_pa: string;
    name_hi: string;
    crop_slug: string;
    count: number;
  }[];
  crop_distribution: {
    crop_slug: string;
    name_en: string;
    name_pa: string;
    name_hi: string;
    count: number;
  }[];
  recent_diagnoses: Diagnosis[];
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  referenced_disease_slugs: string[];
  provider?: string | null;
  created_at: string;
}

export interface AssistantChatResponse {
  session_id: number;
  language: LanguageCode;
  reply: string;
  provider: string;
  referenced_diseases: string[];
  disclaimer: string;
  messages: ChatMessage[];
}
