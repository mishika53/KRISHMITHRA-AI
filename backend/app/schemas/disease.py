"""Disease and treatment knowledge base schemas."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel


class DiseaseTreatmentResponse(BaseModel):
    id: int
    category: str
    step_order: int
    content_en: str
    content_pa: str
    content_hi: str
    requires_expert_consultation: bool
    source_reference: str

    model_config = {"from_attributes": True}


class DiseaseSummaryResponse(BaseModel):
    id: int
    crop_id: int
    crop_slug: str
    crop_name_en: str
    crop_name_pa: str
    crop_name_hi: str
    slug: str
    model_label: str
    is_healthy: bool
    severity_level: str
    pathogen_name: str
    name_en: str
    name_pa: str
    name_hi: str
    symptoms_en: str
    symptoms_pa: str
    symptoms_hi: str


class DiseaseDetailResponse(DiseaseSummaryResponse):
    causes_en: str
    causes_pa: str
    causes_hi: str
    environmental_conditions_en: str
    environmental_conditions_pa: str
    environmental_conditions_hi: str
    reference_sources: str
    treatments: List[DiseaseTreatmentResponse]
    localized_explanation: Optional[str] = None
