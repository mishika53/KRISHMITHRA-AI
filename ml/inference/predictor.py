"""ONNX Runtime inference wrapper for KrishiMitra AI crop disease classification."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
import onnxruntime as ort

from ml.inference.preprocess import preprocess_image_bytes

logger = logging.getLogger(__name__)

LOW_CONFIDENCE_MESSAGE = (
    "Unable to confidently identify the disease. "
    "Please upload a clearer image or consult an agricultural expert."
)


@dataclass(frozen=True)
class PredictionCandidate:
    label: str
    crop: str
    disease_slug: str
    display_name: str
    confidence: float
    is_healthy: bool


@dataclass(frozen=True)
class InferenceResult:
    is_confident: bool
    top_prediction: Optional[PredictionCandidate]
    top_k: List[PredictionCandidate]
    confidence_threshold: float
    message: str
    weights_status: str


def _softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - np.max(logits)
    exp_vals = np.exp(shifted)
    return exp_vals / np.sum(exp_vals)


class CropDiseasePredictor:
    """Thread-safe ONNX Runtime predictor with crop filtering and confidence gating."""

    def __init__(
        self,
        model_path: Path | str,
        labels_path: Path | str,
        confidence_threshold: float = 0.65,
        metadata_path: Optional[Path | str] = None,
    ) -> None:
        self.model_path = Path(model_path)
        self.labels_path = Path(labels_path)
        self.confidence_threshold = confidence_threshold

        if not self.model_path.exists():
            raise FileNotFoundError(
                f"ONNX model not found at {self.model_path}. "
                "Run `python -m ml.training.export_onnx` to generate or export the model."
            )
        if not self.labels_path.exists():
            raise FileNotFoundError(f"Class labels file not found at {self.labels_path}.")

        with self.labels_path.open("r", encoding="utf-8") as handle:
            raw_labels = json.load(handle)
        self.labels: Dict[int, dict] = {int(k): v for k, v in raw_labels.items()}

        self.weights_status = "unknown"
        resolved_meta = Path(metadata_path) if metadata_path else self.model_path.parent / "model_metadata.json"
        if resolved_meta.exists():
            with resolved_meta.open("r", encoding="utf-8") as handle:
                meta = json.load(handle)
                self.weights_status = str(meta.get("weights_status", "unknown"))

        # CPUExecutionProvider is universally reliable on Windows & Linux servers
        self.session = ort.InferenceSession(
            str(self.model_path),
            providers=["CPUExecutionProvider"],
        )
        self.input_name = self.session.get_inputs()[0].name
        self.output_name = self.session.get_outputs()[0].name
        logger.info("Loaded ONNX model %s (status=%s)", self.model_path.name, self.weights_status)

    def predict(
        self,
        image_bytes: bytes,
        crop_filter: Optional[str] = None,
        top_k: int = 3,
    ) -> InferenceResult:
        """Run preprocessing, ONNX inference, optional crop filtering, and confidence gating."""
        tensor = preprocess_image_bytes(image_bytes)
        outputs = self.session.run([self.output_name], {self.input_name: tensor})
        logits = np.asarray(outputs[0][0], dtype=np.float64)
        probs = _softmax(logits)

        candidates: List[PredictionCandidate] = []
        normalized_crop = crop_filter.strip().lower() if crop_filter else None

        for idx, prob in enumerate(probs):
            meta = self.labels.get(idx)
            if meta is None:
                continue
            if normalized_crop and normalized_crop != "auto" and meta["crop"].lower() != normalized_crop:
                continue
            candidates.append(
                PredictionCandidate(
                    label=meta["label"],
                    crop=meta["crop"],
                    disease_slug=meta["disease_slug"],
                    display_name=meta["display_name"],
                    confidence=float(prob),
                    is_healthy=bool(meta.get("is_healthy", False)),
                )
            )

        # If crop filter excluded everything, fall back to global top-k
        if not candidates:
            for idx, prob in enumerate(probs):
                meta = self.labels.get(idx)
                if meta is None:
                    continue
                candidates.append(
                    PredictionCandidate(
                        label=meta["label"],
                        crop=meta["crop"],
                        disease_slug=meta["disease_slug"],
                        display_name=meta["display_name"],
                        confidence=float(prob),
                        is_healthy=bool(meta.get("is_healthy", False)),
                    )
                )

        # Re-normalize probabilities within selected crop if crop_filter was applied
        # ONLY when the raw global softmax doesn't artificially inflate low-evidence noise:
        # Wait: keeping raw global softmax prevents false confidence when an unrelated image
        # is uploaded under a selected crop! That ensures uncertain images trigger low-confidence guard.
        candidates.sort(key=lambda c: c.confidence, reverse=True)
        top_candidates = candidates[: max(1, top_k)]
        best = top_candidates[0] if top_candidates else None

        if best is None or best.confidence < self.confidence_threshold:
            return InferenceResult(
                is_confident=False,
                top_prediction=best,
                top_k=top_candidates,
                confidence_threshold=self.confidence_threshold,
                message=LOW_CONFIDENCE_MESSAGE,
                weights_status=self.weights_status,
            )

        return InferenceResult(
            is_confident=True,
            top_prediction=best,
            top_k=top_candidates,
            confidence_threshold=self.confidence_threshold,
            message="Confident prediction generated.",
            weights_status=self.weights_status,
        )
