import * as ort from "onnxruntime-web/wasm";
import { getCachedDiseaseByLabel } from "../db/offlineDb";
import type { Diagnosis, LanguageCode, PredictionCandidate } from "../types";

const INPUT_SIZE = 224;
const IMAGENET_MEAN = [0.485, 0.456, 0.406];
const IMAGENET_STD = [0.229, 0.224, 0.225];

const MODEL_URL = import.meta.env.VITE_MODEL_URL || "/models/krishimitra_crop_disease.onnx";
const LABELS_URL = import.meta.env.VITE_LABELS_URL || "/models/class_labels.json";
const DEFAULT_THRESHOLD = Number(import.meta.env.VITE_CONFIDENCE_THRESHOLD || 0.65);

interface LabelEntry {
  label: string;
  crop: string;
  disease_slug: string;
  display_name: string;
  is_healthy: boolean;
}

let cachedSession: ort.InferenceSession | null = null;
let cachedLabels: Record<number, LabelEntry> | null = null;

function configureOrtWasm() {
  ort.env.wasm.wasmPaths = "/ort/";
  ort.env.wasm.numThreads = 1;
}

async function loadModelAndLabels(): Promise<{
  session: ort.InferenceSession;
  labels: Record<number, LabelEntry>;
}> {
  configureOrtWasm();

  if (!cachedLabels) {
    const resp = await fetch(LABELS_URL);
    if (!resp.ok) {
      throw new Error("Offline class labels file could not be loaded.");
    }
    const raw = (await resp.json()) as Record<string, LabelEntry>;
    cachedLabels = Object.fromEntries(Object.entries(raw).map(([k, v]) => [Number(k), v]));
  }

  if (!cachedSession) {
    cachedSession = await ort.InferenceSession.create(MODEL_URL, {
      executionProviders: ["wasm"],
    });
  }

  return { session: cachedSession, labels: cachedLabels };
}

export function softmax(logits: Float32Array | number[]): number[] {
  const arr = Array.from(logits);
  const maxVal = Math.max(...arr);
  const exps = arr.map((v) => Math.exp(v - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

/**
 * Preprocess an image File/Blob to NCHW float32 tensor [1, 3, 224, 224]
 * matching Python `ml/inference/preprocess.py`.
 */
async function preprocessImageToTensor(imageBlob: Blob): Promise<ort.Tensor> {
  const objectUrl = URL.createObjectURL(imageBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image for offline inference"));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = INPUT_SIZE;
    canvas.height = INPUT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable for image preprocessing");
    }

    ctx.drawImage(img, 0, 0, INPUT_SIZE, INPUT_SIZE);
    const { data } = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE);

    const pixelCount = INPUT_SIZE * INPUT_SIZE;
    const floatData = new Float32Array(3 * pixelCount);

    for (let i = 0; i < pixelCount; i++) {
      const r = data[i * 4] / 255.0;
      const g = data[i * 4 + 1] / 255.0;
      const b = data[i * 4 + 2] / 255.0;

      floatData[i] = (r - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
      floatData[pixelCount + i] = (g - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
      floatData[2 * pixelCount + i] = (b - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
    }

    return new ort.Tensor("float32", floatData, [1, 3, INPUT_SIZE, INPUT_SIZE]);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function runOfflineOnnxDiagnosis(params: {
  imageFile: File;
  imagePreviewDataUrl: string;
  cropSlug?: string;
  language: LanguageCode;
  threshold?: number;
}): Promise<Diagnosis> {
  const { imageFile, imagePreviewDataUrl, cropSlug, language, threshold = DEFAULT_THRESHOLD } = params;
  const { session, labels } = await loadModelAndLabels();
  const inputTensor = await preprocessImageToTensor(imageFile);

  const inputName = session.inputNames[0] || "pixel_values";
  const outputName = session.outputNames[0] || "logits";
  const results = await session.run({ [inputName]: inputTensor });
  const rawLogits = results[outputName].data as Float32Array;
  const probs = softmax(rawLogits);

  const filter = cropSlug && cropSlug !== "auto" ? cropSlug.toLowerCase() : null;
  let candidates: PredictionCandidate[] = [];

  for (let idx = 0; idx < probs.length; idx++) {
    const meta = labels[idx];
    if (!meta) continue;
    if (filter && meta.crop.toLowerCase() !== filter) continue;
    candidates.push({
      label: meta.label,
      crop: meta.crop,
      disease_slug: meta.disease_slug,
      display_name: meta.display_name,
      confidence: Number(probs[idx].toFixed(4)),
      is_healthy: meta.is_healthy,
    });
  }

  if (candidates.length === 0) {
    candidates = Object.entries(labels).map(([idxStr, meta]) => ({
      label: meta.label,
      crop: meta.crop,
      disease_slug: meta.disease_slug,
      display_name: meta.display_name,
      confidence: Number((probs[Number(idxStr)] || 0).toFixed(4)),
      is_healthy: meta.is_healthy,
    }));
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  const topK = candidates.slice(0, 3);
  const best = topK[0];
  const isConfident = Boolean(best && best.confidence >= threshold);

  const cachedDisease = isConfident && best ? await getCachedDiseaseByLabel(best.label) : undefined;

  const lowConfMsg =
    "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.";

  return {
    id: `offline-${Date.now()}`,
    image_url: imagePreviewDataUrl,
    predicted_label: isConfident && best ? best.label : null,
    confidence_score: best ? best.confidence : 0,
    is_confident: isConfident,
    is_healthy: isConfident && best ? best.is_healthy : false,
    inference_mode: "offline_local",
    language,
    low_confidence_message: isConfident ? null : lowConfMsg,
    top_predictions: topK,
    disease: cachedDisease || null,
    created_at: new Date().toISOString(),
    pending_sync: true,
  };
}
