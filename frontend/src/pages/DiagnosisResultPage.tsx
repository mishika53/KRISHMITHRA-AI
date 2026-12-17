import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudSun,
  Download,
  FileWarning,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { CardSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getCachedDiagnosisById } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { detectionApi, resolveMediaUrl } from "../services/api";
import type { Diagnosis } from "../types";
import { downloadDiagnosisPdf } from "../utils/pdfReport";

export const DiagnosisResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { isOnline } = useAuth();
  const { language, t } = useLanguage();

  const stateDiag = (location.state as { diagnosis?: Diagnosis } | null)?.diagnosis || null;
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(stateDiag);
  const [loading, setLoading] = useState(!stateDiag);

  useEffect(() => {
    if (!id) return;
    let active = true;

    void (async () => {
      try {
        if (isOnline && !id.startsWith("offline-")) {
          const fresh = await detectionApi.detail(id, language);
          if (active) setDiagnosis(fresh);
        } else {
          const cached = await getCachedDiagnosisById(id);
          if (active && cached) setDiagnosis(cached);
        }
      } catch {
        const cached = await getCachedDiagnosisById(id);
        if (active && cached) setDiagnosis(cached);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, isOnline, language]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <CardSkeleton count={2} />
      </div>
    );
  }

  if (!diagnosis) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-gray-600">Diagnosis report not found.</p>
        <Link to="/detect" className="mt-4 inline-block rounded-xl bg-forest-800 px-5 py-3 text-white font-semibold">
          {t.result.scanAnother}
        </Link>
      </div>
    );
  }

  const confidencePct = (diagnosis.confidence_score * 100).toFixed(1);
  const disease = diagnosis.disease;
  const treatments = disease?.treatments.filter((item) => item.category === "treatment") || [];
  const preventions = disease?.treatments.filter((item) => item.category === "prevention") || [];
  const precautions = disease?.treatments.filter((item) => item.category === "precaution") || [];

  const modeLabel =
    diagnosis.inference_mode === "offline_local"
      ? t.result.offlineMode
      : diagnosis.inference_mode === "offline_synced"
      ? t.result.syncedMode
      : t.result.onlineMode;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Summary Card */}
      <div className="overflow-hidden rounded-3xl border border-forest-100 bg-white shadow-sm">
        <div className="grid gap-6 p-6 md:grid-cols-5">
          <div className="md:col-span-2">
            <img
              src={resolveMediaUrl(diagnosis.image_url)}
              alt="Uploaded crop leaf"
              className="h-60 w-full rounded-2xl border border-gray-100 object-cover bg-forest-50"
            />
          </div>

          <div className="flex flex-col justify-between space-y-4 md:col-span-3">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800">
                  {modeLabel}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(diagnosis.created_at).toLocaleString()}
                </span>
              </div>

              {!diagnosis.is_confident || !disease ? (
                <div className="mt-2 space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
                  <div className="flex items-center gap-2 text-amber-900 font-bold">
                    <FileWarning className="h-5 w-5 shrink-0" />
                    <span>{t.result.uncertainBadge}</span>
                  </div>
                  <p className="text-sm text-amber-900 leading-relaxed">
                    {diagnosis.low_confidence_message || t.result.lowConfOfflineNote}
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-1 flex items-center gap-2">
                    {diagnosis.is_healthy ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" />
                        {t.result.healthyBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                        <AlertTriangle className="h-4 w-4" />
                        {t.result.diseasedBadge}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-forest-800">
                      {pickLocalized(disease, "crop_name", language)}
                    </span>
                  </div>

                  <h1 className="mt-2 text-2xl font-extrabold text-forest-900 sm:text-3xl">
                    {pickLocalized(disease, "name", language)}
                  </h1>
                  {disease.pathogen_name && (
                    <p className="text-xs italic text-gray-500">{disease.pathogen_name}</p>
                  )}
                </>
              )}

              {/* Confidence Bar */}
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs font-semibold text-gray-600">
                  <span>{t.result.confidence}</span>
                  <span>{confidencePct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${
                      diagnosis.is_confident ? "bg-forest-700" : "bg-amber-500"
                    }`}
                    style={{ width: `${Math.min(100, Number(confidencePct))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => downloadDiagnosisPdf(diagnosis)}
                className="inline-flex items-center gap-2 rounded-xl bg-forest-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-forest-700"
              >
                <Download className="h-4 w-4" />
                <span>{t.result.downloadPdf}</span>
              </button>

              {typeof diagnosis.id === "number" && (
                <Link
                  to={`/assistant?diagnosisId=${diagnosis.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-harvest-500 px-4 py-2.5 text-sm font-bold text-forest-900 hover:bg-harvest-400"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>{t.result.askAssistant}</span>
                </Link>
              )}

              <Link
                to="/detect"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                <Camera className="h-4 w-4" />
                <span>{t.result.scanAnother}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Verified Disease Guidance */}
      {diagnosis.is_confident && disease && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-forest-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              {t.result.symptoms}
            </h2>
            <p className="text-sm leading-relaxed text-gray-700">
              {pickLocalized(disease, "symptoms", language)}
            </p>
          </div>

          <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-forest-900">
              <ShieldAlert className="h-5 w-5 text-forest-700" />
              {t.result.causes}
            </h2>
            <p className="text-sm leading-relaxed text-gray-700">
              {pickLocalized(disease, "causes", language)}
            </p>
          </div>

          <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm md:col-span-2">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-forest-900">
              <CloudSun className="h-5 w-5 text-forest-700" />
              {t.result.weather}
            </h2>
            <p className="text-sm leading-relaxed text-gray-700">
              {pickLocalized(disease, "environmental_conditions", language)}
            </p>
          </div>

          {treatments.length > 0 && (
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm md:col-span-2">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-forest-900">
                <ShieldCheck className="h-5 w-5 text-forest-700" />
                {t.result.treatments}
              </h2>
              <ul className="space-y-2.5">
                {treatments.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-xl p-3.5 text-sm leading-relaxed ${
                      item.requires_expert_consultation
                        ? "border border-amber-200 bg-amber-50 text-amber-950 font-medium"
                        : "bg-soil-bg text-gray-800"
                    }`}
                  >
                    {pickLocalized(item, "content", language)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(preventions.length > 0 || precautions.length > 0) && (
            <div className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm md:col-span-2">
              <h2 className="mb-3 text-base font-bold text-forest-900">
                {t.result.prevention} & {t.result.precautions}
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
                {[...preventions, ...precautions].map((item) => (
                  <li key={item.id}>{pickLocalized(item, "content", language)}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-forest-100 bg-forest-50 p-4 text-xs text-forest-900 md:col-span-2">
            <strong>{t.result.sources}:</strong> {disease.reference_sources}
          </div>
        </div>
      )}

      {/* Top Model Probabilities */}
      {diagnosis.top_predictions.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-gray-700">{t.result.topCandidates}</h2>
          <div className="space-y-2">
            {diagnosis.top_predictions.map((cand) => (
              <div key={cand.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{cand.display_name}</span>
                <span className="font-mono font-semibold text-forest-800">
                  {(cand.confidence * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
