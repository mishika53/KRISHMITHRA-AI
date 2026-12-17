import axios from "axios";
import type {
  AssistantChatResponse,
  AuthResponse,
  Crop,
  DashboardStats,
  Diagnosis,
  Disease,
  LanguageCode,
  User,
} from "../types";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("km_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (url.startsWith("/uploads/")) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export const authApi = {
  register: async (payload: {
    full_name: string;
    phone?: string;
    email?: string;
    password: string;
    district?: string;
    village?: string;
    preferred_language: LanguageCode;
  }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>("/auth/register", payload);
    return data;
  },
  login: async (payload: { identifier: string; password: string }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>("/auth/login", payload);
    return data;
  },
  getMe: async (): Promise<User> => {
    const { data } = await apiClient.get<User>("/auth/me");
    return data;
  },
  updateMe: async (payload: {
    full_name?: string;
    district?: string;
    village?: string;
    preferred_language?: LanguageCode;
  }): Promise<User> => {
    const { data } = await apiClient.put<User>("/auth/me", payload);
    return data;
  },
};

export const diseaseApi = {
  listCrops: async (): Promise<Crop[]> => {
    const { data } = await apiClient.get<Crop[]>("/crops");
    return data;
  },
  listDiseases: async (params?: {
    crop_slug?: string;
    search?: string;
    include_healthy?: boolean;
  }): Promise<Disease[]> => {
    const { data } = await apiClient.get<Disease[]>("/diseases", { params });
    return data;
  },
  getDisease: async (id: number, language: LanguageCode): Promise<Disease> => {
    const { data } = await apiClient.get<Disease>(`/diseases/${id}`, { params: { language } });
    return data;
  },
};

export const detectionApi = {
  predict: async (file: File, cropSlug: string, language: LanguageCode): Promise<Diagnosis> => {
    const formData = new FormData();
    formData.append("file", file);
    if (cropSlug && cropSlug !== "auto") {
      formData.append("crop_slug", cropSlug);
    }
    formData.append("language", language);
    const { data } = await apiClient.post<Diagnosis>("/detection/predict", formData);
    return data;
  },
  syncOffline: async (diag: Diagnosis): Promise<Diagnosis> => {
    const cropSlug = diag.top_predictions[0]?.crop || diag.disease?.crop_slug || undefined;
    const { data } = await apiClient.post<Diagnosis>("/detection/sync", {
      crop_slug: cropSlug,
      predicted_label: diag.predicted_label,
      confidence_score: diag.confidence_score,
      is_confident: diag.is_confident,
      is_healthy: diag.is_healthy,
      language: diag.language,
      top_predictions: diag.top_predictions,
      image_reference: "offline-local-capture",
    });
    return data;
  },
  history: async (cropSlug?: string): Promise<{ items: Diagnosis[]; total: number }> => {
    const { data } = await apiClient.get<{ items: Diagnosis[]; total: number }>("/detection/history", {
      params: cropSlug ? { crop_slug: cropSlug } : undefined,
    });
    return data;
  },
  detail: async (id: string | number, language: LanguageCode): Promise<Diagnosis> => {
    const { data } = await apiClient.get<Diagnosis>(`/detection/${id}`, {
      params: { language },
    });
    return data;
  },
};

export const assistantApi = {
  chat: async (payload: {
    message: string;
    language: LanguageCode;
    session_id?: number;
    diagnosis_id?: number;
    crop_slug?: string;
  }): Promise<AssistantChatResponse> => {
    const { data } = await apiClient.post<AssistantChatResponse>("/assistant/chat", payload);
    return data;
  },
};

export const dashboardApi = {
  stats: async (): Promise<DashboardStats> => {
    const { data } = await apiClient.get<DashboardStats>("/dashboard/stats");
    return data;
  },
};
