import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Sprout } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || "/dashboard";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password) {
      setError("Please enter your phone/email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      showToast(t.dashboard.welcome, "success");
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Login failed. Check your credentials.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-70px)] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-800 text-harvest-400">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-forest-900">{t.auth.loginTitle}</h1>
            <p className="text-xs text-gray-600">{t.auth.loginSubtitle}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">
              {t.auth.identifier}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="9876543210 or farmer@example.com"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">
              {t.auth.password}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-forest-700 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-800 px-5 py-3.5 text-base font-bold text-white transition hover:bg-forest-700 disabled:opacity-60"
          >
            <LogIn className="h-5 w-5" />
            <span>{submitting ? "..." : t.auth.submitLogin}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t.auth.noAccount}{" "}
          <Link to="/register" className="font-bold text-forest-800 hover:underline">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
};
