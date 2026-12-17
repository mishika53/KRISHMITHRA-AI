"""ONNX inference service wrapper managing model lifecycle and uploads."""

from __future__ import annotations

import logging
import sys
import uuid
from pathlib import Path
from typing import Optional

from app.core.config import PROJECT_ROOT, get_settings

# Ensure project root is importable for `ml.inference`
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.inference.predictor import CropDiseasePredictor, InferenceResult

logger = logging.getLogger(__name__)

_PREDICTOR_INSTANCE: Optional[CropDiseasePredictor] = None


def get_predictor() -> CropDiseasePredictor:
    """Return cached CropDiseasePredictor singleton configured from environment."""
    global _PREDICTOR_INSTANCE
    if _PREDICTOR_INSTANCE is None:
        settings = get_settings()
        _PREDICTOR_INSTANCE = CropDiseasePredictor(
            model_path=settings.ML_MODEL_PATH,
            labels_path=settings.ML_LABELS_PATH,
            confidence_threshold=settings.ML_CONFIDENCE_THRESHOLD,
        )
    return _PREDICTOR_INSTANCE


def set_predictor_for_testing(predictor: Optional[CropDiseasePredictor]) -> None:
    """Allow dependency override in automated tests without patching internals."""
    global _PREDICTOR_INSTANCE
    _PREDICTOR_INSTANCE = predictor


class InferenceService:
    def __init__(self, predictor: Optional[CropDiseasePredictor] = None) -> None:
        self.settings = get_settings()
        self.predictor = predictor

    def save_uploaded_image(self, image_bytes: bytes, ext: str) -> str:
        upload_dir = Path(self.settings.UPLOAD_DIR)
        upload_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.{ext}"
        dest = upload_dir / filename
        dest.write_bytes(image_bytes)
        return f"/uploads/{filename}"

    def run_inference(self, image_bytes: bytes, crop_slug: Optional[str] = None) -> InferenceResult:
        predictor = self.predictor or get_predictor()
        return predictor.predict(image_bytes=image_bytes, crop_filter=crop_slug, top_k=3)
