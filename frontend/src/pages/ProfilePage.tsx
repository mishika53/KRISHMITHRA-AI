import React, { useEffect, useState } from "react";
import { Database, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { getCachedDiseases } from "../db/offlineDb";
import { LANGUAGE_LABELS } from "../i18n";
import { authApi } from "../services/api";
import type { LanguageCode } from "../types";

export const ProfilePage: React.FC = () => {
  const { user, updateUser, pendingSyncCount, isOnline } = useAuth();
  const { setLanguage, t } = useLanguage();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [district, setDistrict] = useState(user?.district || "");
  const [village, setVillage] = useState(user?.village || "");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    (user?.preferred_language as LanguageCode) || "pa"
  );
  const [cachedDiseaseCount, setCachedDiseaseCount] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getCachedDiseases().then((list) => setCachedDiseaseCount(list.length));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authApi.updateMe({
        full_name: fullName.trim(),
        district: district.trim(),
        village: village.trim(),
        preferred_language: preferredLanguage,
      });
      updateUser(updated);
      setLanguage(preferredLanguage);
      showToast(t.profile.savedToast, "success");
    } catch (err: any) {
      showToast(err?.response?.data?.detail || "Could not update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t.profile.title}</h1>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-3xl border border-forest-100 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.fullName}</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.district}</label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.village}</label>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.preferredLang}</label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
          >
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={!isOnline || saving}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-800 px-6 py-3 text-base font-bold text-white hover:bg-forest-700 disabled:opacity-50"
        >
          <Save className="h-5 w-5" />
          <span>{saving ? "..." : t.profile.saveBtn}</span>
        </button>
      </form>

      <div className="rounded-3xl border border-forest-100 bg-forest-50 p-6 space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-forest-900">
          <Database className="h-5 w-5" />
          {t.profile.offlineCacheTitle}
        </h2>
        <p className="text-sm text-gray-700">
          {t.profile.cachedDiseases}: <strong>{cachedDiseaseCount}</strong>
        </p>
        <p className="text-sm text-gray-700">
          {t.profile.pendingSyncCount}: <strong>{pendingSyncCount}</strong>
        </p>
      </div>
    </div>
  );
};
