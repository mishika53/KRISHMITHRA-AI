import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Search } from "lucide-react";
import { CardSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { cacheCropsAndDiseases, getCachedCrops, getCachedDiseases } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { diseaseApi } from "../services/api";
import type { Crop, Disease } from "../types";

export const KnowledgeBasePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCrop = searchParams.get("crop") || "";

  const { isOnline } = useAuth();
  const { language, t } = useLanguage();
  const [crops, setCrops] = useState<Crop[]>([]);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [selectedCrop, setSelectedCrop] = useState(initialCrop);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        if (isOnline) {
          const [cList, dList] = await Promise.all([
            diseaseApi.listCrops(),
            diseaseApi.listDiseases({
              crop_slug: selectedCrop || undefined,
              search: search.trim() || undefined,
              include_healthy: true,
            }),
          ]);
          if (!active) return;
          setCrops(cList);
          setDiseases(dList);
          if (!selectedCrop && !search.trim()) {
            await cacheCropsAndDiseases(cList, dList);
          }
        } else {
          const [cCached, dCached] = await Promise.all([getCachedCrops(), getCachedDiseases()]);
          if (!active) return;
          setCrops(cCached);
          const q = search.trim().toLowerCase();
          const filtered = dCached.filter((d) => {
            if (selectedCrop && d.crop_slug !== selectedCrop) return false;
            if (!q) return true;
            return (
              d.name_en.toLowerCase().includes(q) ||
              d.name_pa.toLowerCase().includes(q) ||
              d.name_hi.toLowerCase().includes(q) ||
              d.symptoms_en.toLowerCase().includes(q)
            );
          });
          setDiseases(filtered);
        }
      } catch {
        const [cCached, dCached] = await Promise.all([getCachedCrops(), getCachedDiseases()]);
        if (active) {
          setCrops(cCached);
          setDiseases(dCached);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isOnline, selectedCrop, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t.knowledge.title}</h1>
        <p className="mt-1 text-sm text-gray-600">{t.knowledge.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.knowledge.searchPlaceholder}
            className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-11 pr-4 text-sm focus:border-forest-700 focus:outline-none"
          />
        </div>
        <select
          value={selectedCrop}
          onChange={(e) => setSelectedCrop(e.target.value)}
          className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold focus:border-forest-700 focus:outline-none"
        >
          <option value="">{t.history.allCrops}</option>
          {crops.map((c) => (
            <option key={c.slug} value={c.slug}>
              {pickLocalized(c, "name", language)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : diseases.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-forest-200 bg-white p-12 text-center text-gray-600">
          {t.knowledge.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {diseases.map((d) => (
            <article
              key={d.id}
              className="rounded-2xl border border-forest-100 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-forest-100 px-3 py-0.5 text-xs font-bold text-forest-900">
                    {pickLocalized(d, "crop_name", language)}
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-forest-900">
                    {pickLocalized(d, "name", language)}
                  </h2>
                  {d.pathogen_name && <p className="text-xs italic text-gray-500">{d.pathogen_name}</p>}
                </div>
                <span className="rounded-xl bg-soil-bg px-3 py-1 text-xs font-semibold text-gray-700 capitalize">
                  {t.knowledge.severity}: {d.severity_level}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 text-sm">
                <div>
                  <h3 className="font-bold text-forest-900">{t.result.symptoms}</h3>
                  <p className="mt-1 text-gray-700">{pickLocalized(d, "symptoms", language)}</p>
                </div>
                <div>
                  <h3 className="font-bold text-forest-900">{t.result.causes}</h3>
                  <p className="mt-1 text-gray-700">{pickLocalized(d, "causes", language)}</p>
                </div>
              </div>

              {d.treatments.length > 0 && (
                <div className="rounded-xl bg-soil-bg p-4 text-sm">
                  <h3 className="mb-2 flex items-center gap-1.5 font-bold text-forest-900">
                    <BookOpen className="h-4 w-4" />
                    {t.result.treatments} & {t.result.prevention}
                  </h3>
                  <ul className="list-disc space-y-1.5 pl-5 text-gray-700">
                    {d.treatments.map((item) => (
                      <li key={item.id}>{pickLocalized(item, "content", language)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-gray-500">
                <strong>{t.result.sources}:</strong> {d.reference_sources}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
