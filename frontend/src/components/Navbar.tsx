import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Camera,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  Sprout,
  User,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { LANGUAGE_LABELS } from "../i18n";
import type { LanguageCode } from "../types";

export const Navbar: React.FC = () => {
  const { user, isOnline, pendingSyncCount, syncOfflineReports, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const count = await syncOfflineReports();
      if (count > 0) {
        showToast(`Synced ${count} offline diagnosis report(s).`, "success");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  const navItems = user
    ? [
        { to: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
        { to: "/detect", label: t.nav.detect, icon: Camera },
        { to: "/assistant", label: t.nav.assistant, icon: MessageSquare },
        { to: "/history", label: t.nav.history, icon: History },
        { to: "/knowledge-base", label: t.nav.knowledge, icon: BookOpen },
        { to: "/profile", label: t.nav.profile, icon: User },
      ]
    : [
        { to: "/", label: t.nav.home, icon: Sprout },
        { to: "/knowledge-base", label: t.nav.knowledge, icon: BookOpen },
        { to: "/login", label: t.nav.login, icon: User },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-forest-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-800 text-white shadow-sm">
            <Sprout className="h-6 w-6 text-harvest-400" />
          </div>
          <div>
            <span className="block text-base font-bold leading-tight text-forest-900">
              {t.appName}
            </span>
            <span className="hidden text-[11px] font-medium text-gray-500 sm:block">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-forest-100 text-forest-900"
                    : "text-gray-600 hover:bg-forest-50 hover:text-forest-800"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Online / Offline Badge */}
          <div
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isOnline
                ? "bg-forest-100 text-forest-800"
                : "bg-amber-100 text-amber-900 border border-amber-300"
            }`}
            title={isOnline ? t.status.online : t.status.offlineDesc}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isOnline ? t.status.online : t.status.offline}</span>
          </div>

          {/* Pending Sync Button */}
          {user && isOnline && pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-1 rounded-full bg-harvest-500 px-2.5 py-1 text-xs font-bold text-forest-900 hover:bg-harvest-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{pendingSyncCount}</span>
            </button>
          )}

          {/* Language Selector */}
          <select
            aria-label="Language selector"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="rounded-xl border border-gray-200 bg-soil-bg px-2.5 py-1.5 text-xs font-semibold text-gray-800 focus:border-forest-700 focus:outline-none sm:text-sm"
          >
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-red-700 lg:flex"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.nav.logout}</span>
            </button>
          ) : (
            <Link
              to="/register"
              className="hidden rounded-xl bg-forest-800 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-700 sm:inline-block"
            >
              {t.nav.register}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-xl p-2 text-gray-700 hover:bg-forest-50 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Offline Info Strip */}
      {!isOnline && (
        <div className="bg-amber-50 border-t border-amber-200 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
          {t.status.offlineDesc}
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-forest-100 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold ${
                    isActive ? "bg-forest-100 text-forest-900" : "text-gray-700 hover:bg-forest-50"
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </NavLink>
            ))}
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-semibold text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-5 w-5" />
                <span>{t.nav.logout}</span>
              </button>
            ) : (
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="mt-1 rounded-xl bg-forest-800 px-4 py-3 text-center text-base font-semibold text-white"
              >
                {t.nav.register}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
