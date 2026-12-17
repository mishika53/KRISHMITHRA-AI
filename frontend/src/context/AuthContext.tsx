import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cacheCropsAndDiseases, getPendingSyncDiagnoses, markDiagnosisSynced } from "../db/offlineDb";
import { authApi, detectionApi, diseaseApi } from "../services/api";
import type { LanguageCode, User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  syncOfflineReports: () => Promise<number>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: {
    full_name: string;
    phone?: string;
    email?: string;
    password: string;
    district?: string;
    village?: string;
    preferred_language: LanguageCode;
  }) => Promise<void>;
  updateUser: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("km_access_token"));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("km_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(token));
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  const refreshPendingCount = useCallback(async () => {
    try {
      const pending = await getPendingSyncDiagnoses();
      setPendingSyncCount(pending.length);
    } catch {
      setPendingSyncCount(0);
    }
  }, []);

  const syncOfflineReports = useCallback(async (): Promise<number> => {
    if (!navigator.onLine || !localStorage.getItem("km_access_token")) return 0;
    const pending = await getPendingSyncDiagnoses();
    let syncedCount = 0;
    for (const item of pending) {
      try {
        const synced = await detectionApi.syncOffline(item);
        await markDiagnosisSynced(String(item.id), synced);
        syncedCount += 1;
      } catch {
        // Leave item in queue for next retry
      }
    }
    await refreshPendingCount();
    return syncedCount;
  }, [refreshPendingCount]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncOfflineReports();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncOfflineReports]);

  // Preload verified crops & disease guides into IndexedDB for offline access
  useEffect(() => {
    if (!isOnline) return;
    void (async () => {
      try {
        const [crops, diseases] = await Promise.all([
          diseaseApi.listCrops(),
          diseaseApi.listDiseases({ include_healthy: true }),
        ]);
        await cacheCropsAndDiseases(crops, diseases);
      } catch {
        // Keep existing cached knowledge if backend unreachable
      }
    })();
  }, [isOnline]);

  useEffect(() => {
    void refreshPendingCount();
    if (!token) {
      setLoading(false);
      return;
    }

    if (!navigator.onLine) {
      setLoading(false);
      return;
    }

    let active = true;
    void (async () => {
      try {
        const me = await authApi.getMe();
        if (!active) return;
        setUser(me);
        localStorage.setItem("km_user", JSON.stringify(me));
      } catch {
        if (!active) return;
        localStorage.removeItem("km_access_token");
        localStorage.removeItem("km_user");
        setToken(null);
        setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [token, refreshPendingCount]);

  const login = async (identifier: string, password: string) => {
    const res = await authApi.login({ identifier, password });
    localStorage.setItem("km_access_token", res.access_token);
    localStorage.setItem("km_user", JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const register = async (payload: {
    full_name: string;
    phone?: string;
    email?: string;
    password: string;
    district?: string;
    village?: string;
    preferred_language: LanguageCode;
  }) => {
    const res = await authApi.register(payload);
    localStorage.setItem("km_access_token", res.access_token);
    localStorage.setItem("km_user", JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const updateUser = (updated: User) => {
    setUser(updated);
    localStorage.setItem("km_user", JSON.stringify(updated));
  };

  const logout = () => {
    localStorage.removeItem("km_access_token");
    localStorage.removeItem("km_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isOnline,
        pendingSyncCount,
        syncOfflineReports,
        login,
        register,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
