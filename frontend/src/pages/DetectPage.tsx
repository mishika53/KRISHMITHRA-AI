import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, ImagePlus, RefreshCw, Sparkles, Trash2, UploadCloud, WifiOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { getCachedCrops, saveOfflineDiagnosis } from "../db/offlineDb";
import { pickLocalized } from "../i18n";
import { runOfflineOnnxDiagnosis } from "../ml/offlineClassifier";
import { detectionApi, diseaseApi } from "../services/api";
import type { Crop } from "../types";
import { compressLeafImage } from "../utils/imageCompress";

export const DetectPage: React.FC = () => {
  const { isOnline } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [crops, setCrops] = useState<Crop[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<string>("auto");
  const [compressedFile, setCompressedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [compressionStats, setCompressionStats] = useState<{ origKB: number; compKB: number } | null>(
    null
  );
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const list = await diseaseApi.listCrops();
        setCrops(list);
      } catch {
        const cached = await getCachedCrops();
        setCrops(cached);
      }
    })();
  }, []);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressLeafImage(file);
      setCompressedFile(compressed.file);
      setPreviewUrl(compressed.dataUrl);
      setCompressionStats({
        origKB: Math.round(compressed.originalBytes / 1024),
        compKB: Math.round(compressed.compressedBytes / 1024),
      });
    } catch {
      showToast("Could not read selected image. Please try another photo.", "error");
    }
  };

  const handleClear = () => {
    setCompressedFile(null);
    setPreviewUrl("");
    setCompressionStats(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const handleAnalyze = async () => {
    if (!compressedFile) return;
    setAnalyzing(true);
    try {
      if (isOnline) {
        try {
          const result = await detectionApi.predict(compressedFile, selectedCrop, language);
          await saveOfflineDiagnosis(result);
          navigate(`/diagnoses/${result.id}`, { state: { diagnosis: result } });
          return;
        } catch (err: any) {
          // If server unreachable (e.g. flaky rural network), fall back to offline ONNX
          if (err?.response) {
            const detail = err.response.data?.detail || "Image analysis failed.";
            showToast(detail, "error");
            return;
          }
        }
      }

      // Offline ONNX Runtime Web Inference
      const offlineResult = await runOfflineOnnxDiagnosis({
        imageFile: compressedFile,
        imagePreviewDataUrl: previewUrl,
        cropSlug: selectedCrop,
        language,
      });
      await saveOfflineDiagnosis(offlineResult);
      showToast("Analyzed offline on device.", "info");
      navigate(`/diagnoses/${offlineResult.id}`, { state: { diagnosis: offlineResult } });
    } catch (err: any) {
      showToast(err?.message || "Failed to analyze leaf image.", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t.detect.title}</h1>
        <p className="mt-1 text-sm text-gray-600">{t.detect.subtitle}</p>
      </div>

      {!isOnline && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{t.detect.offlineBanner}</p>
        </div>
      )}

      <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm space-y-6">
        {/* Crop Selector */}
        <div>
          <label className="mb-2 block text-sm font-bold text-gray-800">{t.detect.selectCrop}</label>
          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-soil-bg px-4 py-3 text-base font-medium focus:border-forest-700 focus:outline-none"
          >
            <option value="auto">{t.detect.autoDetect}</option>
            {crops.length > 0
              ? crops.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {pickLocalized(c, "name", language)}
                  </option>
                ))
              : ["wheat", "rice", "cotton", "mustard"].map((slug) => (
                  <option key={slug} value={slug}>
                    {slug.toUpperCase()}
                  </option>
                ))}
          </select>
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void handleFileSelected(e.target.files?.[0])}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void handleFileSelected(e.target.files?.[0])}
        />

        {/* Upload / Preview Area */}
        {!previewUrl ? (
          <div className="rounded-2xl border-2 border-dashed border-forest-200 bg-forest-50/40 p-8 text-center">
            <UploadCloud className="mx-auto mb-3 h-12 w-12 text-forest-700" />
            <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-2xl bg-forest-800 px-6 py-4 text-base font-bold text-white shadow hover:bg-forest-700"
              >
                <Camera className="h-5 w-5" />
                <span>{t.detect.cameraBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-2xl border border-forest-700 bg-white px-6 py-4 text-base font-bold text-forest-800 hover:bg-forest-50"
              >
                <ImagePlus className="h-5 w-5" />
                <span>{t.detect.galleryBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-forest-200 bg-black/5">
              <img
                src={previewUrl}
                alt="Leaf preview"
                className="mx-auto max-h-80 w-full object-contain"
              />
            </div>

            {compressionStats && (
              <p className="text-xs font-medium text-forest-800">
                ✓ {t.detect.compressedNote}: {compressionStats.origKB} KB → {compressionStats.compKB} KB
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t.detect.replaceBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>{t.detect.removeBtn}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-forest-800 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-forest-700 disabled:opacity-60"
            >
              <Sparkles className="h-5 w-5 text-harvest-400" />
              <span>{analyzing ? t.detect.analyzing : t.detect.analyzeBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* Photo Tips */}
      <div className="rounded-2xl border border-forest-100 bg-forest-50/70 p-5">
        <h2 className="mb-2 text-sm font-bold text-forest-900">{t.detect.tipsTitle}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          <li>{t.detect.tip1}</li>
          <li>{t.detect.tip2}</li>
          <li>{t.detect.tip3}</li>
        </ul>
      </div>
    </div>
  );
};
