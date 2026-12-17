import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Camera, CheckCircle2, ShieldCheck, Smartphone, WifiOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getCachedCrops } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { diseaseApi } from "../services/api";
import type { Crop } from "../types";

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [crops, setCrops] = useState<Crop[]>([]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const list = await diseaseApi.listCrops();
        if (mounted) setCrops(list);
      } catch {
        const cached = await getCachedCrops();
        if (mounted) setCrops(cached);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#F8FAF7]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-900 via-forest-800 to-forest-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-forest-700/80 px-4 py-1.5 text-xs font-semibold text-harvest-400 ring-1 ring-white/15 sm:text-sm">
              <WifiOff className="h-4 w-4" />
              {t.landing.badge}
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              {t.landing.heroTitle}
            </h1>

            <p className="text-base text-forest-100 sm:text-lg leading-relaxed">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                to={user ? "/detect" : "/register"}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-harvest-500 px-6 py-4 text-base font-bold text-forest-900 shadow-lg transition hover:bg-harvest-400"
              >
                <Camera className="h-5 w-5" />
                <span>{user ? t.landing.ctaScan : t.landing.ctaRegister}</span>
                <ArrowRight className="h-5 w-5" />
              </Link>

              <Link
                to={user ? "/dashboard" : "/knowledge-base"}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-6 py-4 text-base font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20"
              >
                <BookOpen className="h-5 w-5" />
                <span>{user ? t.landing.ctaDashboard : t.nav.knowledge}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="mb-8 text-center text-2xl font-bold text-forest-900 sm:text-3xl">
          {t.landing.howTitle}
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Smartphone, title: t.landing.step1Title, desc: t.landing.step1Desc },
            { icon: ShieldCheck, title: t.landing.step2Title, desc: t.landing.step2Desc },
            { icon: CheckCircle2, title: t.landing.step3Title, desc: t.landing.step3Desc },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-forest-100 text-forest-800">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-gray-900">{title}</h3>
              <p className="text-sm leading-relaxed text-gray-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Crops */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-forest-900 sm:text-2xl">
              {t.landing.cropsTitle}
            </h2>
            <Link
              to="/knowledge-base"
              className="text-sm font-semibold text-forest-800 hover:underline"
            >
              {t.nav.knowledge} →
            </Link>
          </div>

          {crops.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {crops.map((crop) => (
                <Link
                  key={crop.slug}
                  to={`/knowledge-base?crop=${crop.slug}`}
                  className="rounded-2xl border border-forest-100 bg-soil-bg p-5 transition hover:border-forest-600 hover:bg-forest-50"
                >
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-forest-700">
                    {crop.season}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {pickLocalized(crop, "name", language)}
                  </h3>
                  <p className="mt-1 text-xs italic text-gray-500">{crop.scientific_name}</p>
                  <p className="mt-2 text-sm text-gray-600 line-clamp-3">
                    {pickLocalized(crop, "description", language)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {["wheat", "rice", "cotton", "mustard"].map((slug) => (
                <div
                  key={slug}
                  className="rounded-2xl border border-forest-100 bg-soil-bg p-5 text-sm font-semibold capitalize text-forest-900"
                >
                  {slug}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
