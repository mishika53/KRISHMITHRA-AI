"""Disease detection and diagnosis history schemas."""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.disease import DiseaseDetailResponse


class PredictionCandidateSchema(BaseModel):
    label: str
    crop: str
    disease_slug: str
    display_name: str
    confidence: float
    is_healthy: bool


class DiagnosisResponse(BaseModel):
    id: int
    user_id: int
    crop_id: Optional[int] = None
    disease_id: Optional[int] = None
    image_url: str
    predicted_label: Optional[str] = None
    confidence_score: float
    is_confident: bool
    is_healthy: bool
    inference_mode: str
    language: str
    summary_text: Optional[str] = None
    low_confidence_message: Optional[str] = None
    top_predictions: List[PredictionCandidateSchema] = Field(default_factory=list)
    disease: Optional[DiseaseDetailResponse] = None
    created_at: datetime


class OfflineSyncDiagnosisRequest(BaseModel):
    crop_slug: Optional[str] = None
    predicted_label: Optional[str] = None
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    is_confident: bool
    is_healthy: bool = False
    language: Literal["pa", "hi", "en"] = "pa"
    top_predictions: List[PredictionCandidateSchema] = Field(default_factory=list)
    image_reference: str = Field(default="offline-local-capture", max_length=500)


class DiagnosisHistoryResponse(BaseModel):
    items: List[DiagnosisResponse]
    total: int
