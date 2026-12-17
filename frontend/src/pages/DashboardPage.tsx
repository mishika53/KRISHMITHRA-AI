import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, AlertTriangle, Camera, CheckCircle2, HelpCircle, MessageSquare } from "lucide-react";
import { HealthDonutSummary, HorizontalBarChart } from "../components/SimpleCharts";
import { CardSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { cacheDiagnoses, getCachedDiagnoses } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { dashboardApi, resolveMediaUrl } from "../services/api";
import type { DashboardStats, Diagnosis } from "../types";

function buildStatsFromLocal(items: Diagnosis[]): DashboardStats {
  let healthy = 0;
  let diseased = 0;
  let uncertain = 0;
  const diseaseMap = new Map<string, { name_en: string; name_pa: string; name_hi: string; crop_slug: string; count: number }>();
  const cropMap = new Map<string, { name_en: string; name_pa: string; name_hi: string; count: number }>();

  for (const item of items) {
    if (item.disease) {
      const cSlug = item.disease.crop_slug;
      const prevCrop = cropMap.get(cSlug);
      cropMap.set(cSlug, {
        name_en: item.disease.crop_name_en,
        name_pa: item.disease.crop_name_pa,
        name_hi: item.disease.crop_name_hi,
        count: (prevCrop?.count || 0) + 1,
      });
    }
    if (!item.is_confident) {
      uncertain += 1;
    } else if (item.is_healthy) {
      healthy += 1;
    } else {
      diseased += 1;
      if (item.disease) {
        const dSlug = item.disease.slug;
        const prev = diseaseMap.get(dSlug);
        diseaseMap.set(dSlug, {
          name_en: item.disease.name_en,
          name_pa: item.disease.name_pa,
          name_hi: item.disease.name_hi,
          crop_slug: item.disease.crop_slug,
          count: (prev?.count || 0) + 1,
        });
      }
    }
  }

  return {
    total_diagnoses: items.length,
    healthy_count: healthy,
    diseased_count: diseased,
    uncertain_count: uncertain,
    frequent_diseases: Array.from(diseaseMap.entries()).map(([disease_slug, v]) => ({
      disease_slug,
      ...v,
    })),
    crop_distribution: Array.from(cropMap.entries()).map(([crop_slug, v]) => ({
      crop_slug,
      ...v,
    })),
    recent_diagnoses: items.slice(0, 5),
  };
}

export const DashboardPage: React.FC = () => {
  const { user, isOnline } = useAuth();
  const { language, t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (isOnline) {
          const data = await dashboardApi.stats();
          if (!active) return;
          setStats(data);
          await cacheDiagnoses(data.recent_diagnoses);
        } else {
          const cached = await getCachedDiagnoses();
          if (active) setStats(buildStatsFromLocal(cached));
        }
      } catch {
        const cached = await getCachedDiagnoses();
        if (active) setStats(buildStatsFromLocal(cached));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isOnline]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-forest-800 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-forest-100">
            {t.dashboard.welcome}, {user?.full_name}
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl">{t.dashboard.title}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/detect"
            className="inline-flex items-center gap-2 rounded-2xl bg-harvest-500 px-5 py-3 text-sm font-bold text-forest-900 shadow hover:bg-harvest-400"
          >
            <Camera className="h-5 w-5" />
            <span>{t.dashboard.quickScan}</span>
          </Link>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-5 py-3 text-sm font-semibold text-white hover:bg-white/25"
          >
            <MessageSquare className="h-5 w-5" />
            <span>{t.dashboard.quickAssistant}</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: t.dashboard.totalScans,
                value: stats?.total_diagnoses ?? 0,
                icon: Activity,
                bg: "bg-forest-50 text-forest-800",
              },
              {
                label: t.dashboard.healthyCount,
                value: stats?.healthy_count ?? 0,
                icon: CheckCircle2,
                bg: "bg-emerald-50 text-emerald-700",
              },
              {
                label: t.dashboard.diseasedCount,
                value: stats?.diseased_count ?? 0,
                icon: AlertTriangle,
                bg: "bg-amber-50 text-amber-700",
              },
              {
                label: t.dashboard.uncertainCount,
                value: stats?.uncertain_count ?? 0,
                icon: HelpCircle,
                bg: "bg-gray-100 text-gray-700",
              },
            ].map(({ label, value, icon: Icon, bg }) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-2xl border border-forest-100 bg-white p-5 shadow-sm"
              >
                <div>
                  <p className="text-sm font-medium text-gray-500">{label}</p>
                  <p className="mt-1 text-3xl font-extrabold text-gray-900">{value}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${bg}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-forest-900">{t.dashboard.healthBreakdown}</h2>
              <HealthDonutSummary
                healthy={stats?.healthy_count ?? 0}
                diseased={stats?.diseased_count ?? 0}
                uncertain={stats?.uncertain_count ?? 0}
                labels={{
                  healthy: t.result.healthyBadge,
                  diseased: t.result.diseasedBadge,
                  uncertain: t.dashboard.uncertainCount,
                }}
              />
            </div>

            <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-forest-900">{t.dashboard.frequentDiseases}</h2>
              <HorizontalBarChart
                items={(stats?.frequent_diseases || []).map((d) => ({
                  label: pickLocalized(d, "name", language),
                  value: d.count,
                  colorClass: "bg-amber-500",
                }))}
                emptyLabel={t.dashboard.noData}
              />
            </div>

            <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-forest-900">{t.dashboard.cropDistribution}</h2>
              <HorizontalBarChart
                items={(stats?.crop_distribution || []).map((c) => ({
                  label: pickLocalized(c, "name", language),
                  value: c.count,
                  colorClass: "bg-forest-700",
                }))}
                emptyLabel={t.dashboard.noData}
              />
            </div>
          </div>

          {/* Recent Detections */}
          <div className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-forest-900">{t.dashboard.recentTitle}</h2>
              <Link to="/history" className="text-sm font-semibold text-forest-800 hover:underline">
                {t.nav.history} →
              </Link>
            </div>

            {!stats || stats.recent_diagnoses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-forest-200 bg-soil-bg p-8 text-center">
                <p className="mb-4 text-sm text-gray-600">{t.dashboard.noData}</p>
                <Link
                  to="/detect"
                  className="inline-flex items-center gap-2 rounded-xl bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <Camera className="h-4 w-4" />
                  <span>{t.dashboard.quickScan}</span>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats.recent_diagnoses.map((diag) => (
                  <Link
                    key={diag.id}
                    to={`/diagnoses/${diag.id}`}
                    state={{ diagnosis: diag }}
                    className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-soil-bg p-3.5 transition hover:border-forest-600"
                  >
                    <img
                      src={resolveMediaUrl(diag.image_url)}
                      alt="Scanned leaf"
                      className="h-16 w-16 rounded-xl object-cover bg-forest-100"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-gray-900">
                        {diag.is_confident && diag.disease
                          ? pickLocalized(diag.disease, "name", language)
                          : t.result.uncertainBadge}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(diag.confidence_score * 100).toFixed(1)}% •{" "}
                        {new Date(diag.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
