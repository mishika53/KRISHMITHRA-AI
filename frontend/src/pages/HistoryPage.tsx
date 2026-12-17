import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye } from "lucide-react";
import { CardSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { cacheDiagnoses, getCachedDiagnoses } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { detectionApi, resolveMediaUrl } from "../services/api";
import type { Diagnosis } from "../types";
import { downloadDiagnosisPdf } from "../utils/pdfReport";

export const HistoryPage: React.FC = () => {
  const { isOnline } = useAuth();
  const { language, t } = useLanguage();
  const [items, setItems] = useState<Diagnosis[]>([]);
  const [cropFilter, setCropFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        if (isOnline) {
          const res = await detectionApi.history(cropFilter || undefined);
          if (!active) return;
          setItems(res.items);
          if (!cropFilter) {
            await cacheDiagnoses(res.items);
          }
        } else {
          const cached = await getCachedDiagnoses();
          const filtered = cropFilter
            ? cached.filter((d) => d.disease?.crop_slug === cropFilter || d.top_predictions[0]?.crop === cropFilter)
            : cached;
          if (active) setItems(filtered);
        }
      } catch {
        const cached = await getCachedDiagnoses();
        if (active) setItems(cached);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOnline, cropFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t.history.title}</h1>
          <p className="mt-1 text-sm text-gray-600">{t.history.subtitle}</p>
        </div>

        <select
          aria-label={t.history.filterCrop}
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold focus:border-forest-700 focus:outline-none"
        >
          <option value="">{t.history.allCrops}</option>
          <option value="wheat">Wheat / ਕਣਕ</option>
          <option value="rice">Rice / ਝੋਨਾ</option>
          <option value="cotton">Cotton / ਨਰਮਾ</option>
          <option value="mustard">Mustard / ਸਰ੍ਹੋਂ</option>
        </select>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-forest-200 bg-white p-12 text-center text-gray-600">
          {t.history.empty}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((diag) => (
            <div
              key={diag.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-forest-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <img
                  src={resolveMediaUrl(diag.image_url)}
                  alt="Crop scan"
                  className="h-20 w-20 shrink-0 rounded-xl object-cover bg-forest-50"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        !diag.is_confident
                          ? "bg-amber-100 text-amber-900"
                          : diag.is_healthy
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {!diag.is_confident
                        ? t.result.uncertainBadge
                        : diag.is_healthy
                        ? t.result.healthyBadge
                        : t.result.diseasedBadge}
                    </span>
                    {diag.pending_sync && (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700">
                        Offline
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-bold text-gray-900">
                    {diag.is_confident && diag.disease
                      ? pickLocalized(diag.disease, "name", language)
                      : t.result.uncertainBadge}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {(diag.confidence_score * 100).toFixed(1)}% •{" "}
                    {new Date(diag.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  to={`/diagnoses/${diag.id}`}
                  state={{ diagnosis: diag }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-forest-700"
                >
                  <Eye className="h-4 w-4" />
                  <span>{t.history.viewReport}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => downloadDiagnosisPdf(diag)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{t.history.downloadPdf}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
