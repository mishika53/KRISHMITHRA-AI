import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sprout, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { LANGUAGE_LABELS } from "../i18n";
import type { LanguageCode } from "../types";

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(language);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!phone.trim() && !email.trim()) {
      setError("Please provide either a mobile number or an email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        password,
        district: district.trim() || undefined,
        village: village.trim() || undefined,
        preferred_language: preferredLanguage,
      });
      setLanguage(preferredLanguage);
      showToast("Account created successfully!", "success");
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : "Registration failed. Please verify your details.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-70px)] max-w-lg items-center px-4 py-8">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-800 text-harvest-400">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-forest-900">{t.auth.registerTitle}</h1>
            <p className="text-xs text-gray-600">{t.auth.registerSubtitle}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.fullName} *</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Gurpreet Singh"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.phone}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.password} *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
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
                placeholder="Ludhiana"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">{t.auth.village}</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Jagraon"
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
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-800 px-5 py-3.5 text-base font-bold text-white transition hover:bg-forest-700 disabled:opacity-60"
          >
            <UserPlus className="h-5 w-5" />
            <span>{submitting ? "..." : t.auth.submitRegister}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t.auth.hasAccount}{" "}
          <Link to="/login" className="font-bold text-forest-800 hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
};
