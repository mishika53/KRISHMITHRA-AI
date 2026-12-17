"""Disease knowledge base serialization and localized plain-language formatting."""

from __future__ import annotations

from typing import List, Optional

from fastapi import HTTPException, status

from app.models.disease import Disease
from app.repositories.disease_repo import DiseaseRepository
from app.schemas.crop import CropResponse
from app.schemas.disease import (
    DiseaseDetailResponse,
    DiseaseSummaryResponse,
    DiseaseTreatmentResponse,
)


def build_localized_explanation(disease: Disease, language: str = "pa") -> str:
    """Build a farmer-friendly structured explanation from verified database records."""
    lang = language if language in ("pa", "hi", "en") else "pa"

    name = getattr(disease, f"name_{lang}")
    symptoms = getattr(disease, f"symptoms_{lang}")
    causes = getattr(disease, f"causes_{lang}")
    conditions = getattr(disease, f"environmental_conditions_{lang}")

    treatments = [getattr(t, f"content_{lang}") for t in disease.treatments if t.category == "treatment"]
    preventions = [getattr(t, f"content_{lang}") for t in disease.treatments if t.category in ("prevention", "precaution")]

    if lang == "pa":
        sections = [
            f"• ਬਿਮਾਰੀ ਦੀ ਪਛਾਣ: {name}",
            f"• ਲੱਛਣ ਕਿਵੇਂ ਪਛਾਣੀਏ: {symptoms}",
            f"• ਇਹ ਕਿਉਂ ਹੁੰਦੀ ਹੈ: {causes}",
            f"• ਅਨੁਕੂਲ ਮੌਸਮ: {conditions}",
        ]
        if treatments:
            sections.append("• ਕਿਸਾਨਾਂ ਨੂੰ ਕੀ ਕਰਨਾ ਚਾਹੀਦਾ ਹੈ: " + " ".join(treatments))
        if preventions:
            sections.append("• ਫੈਲਣ ਤੋਂ ਰੋਕਥਾਮ: " + " ".join(preventions))
        return "\n".join(sections)

    if lang == "hi":
        sections = [
            f"• रोग की पहचान: {name}",
            f"• लक्षण कैसे पहचानें: {symptoms}",
            f"• यह क्यों होता है: {causes}",
            f"• अनुकूल मौसम: {conditions}",
        ]
        if treatments:
            sections.append("• किसानों को क्या करना चाहिए: " + " ".join(treatments))
        if preventions:
            sections.append("• फैलाव से बचाव: " + " ".join(preventions))
        return "\n".join(sections)

    sections = [
        f"• What is this condition: {name}",
        f"• How to recognize it: {symptoms}",
        f"• Why it occurs: {causes}",
        f"• Favorable weather: {conditions}",
    ]
    if treatments:
        sections.append("• What farmers should do: " + " ".join(treatments))
    if preventions:
        sections.append("• How to prevent spreading: " + " ".join(preventions))
    return "\n".join(sections)


def to_disease_summary(disease: Disease) -> DiseaseSummaryResponse:
    crop = disease.crop
    return DiseaseSummaryResponse(
        id=disease.id,
        crop_id=disease.crop_id,
        crop_slug=crop.slug,
        crop_name_en=crop.name_en,
        crop_name_pa=crop.name_pa,
        crop_name_hi=crop.name_hi,
        slug=disease.slug,
        model_label=disease.model_label,
        is_healthy=disease.is_healthy,
        severity_level=disease.severity_level,
        pathogen_name=disease.pathogen_name,
        name_en=disease.name_en,
        name_pa=disease.name_pa,
        name_hi=disease.name_hi,
        symptoms_en=disease.symptoms_en,
        symptoms_pa=disease.symptoms_pa,
        symptoms_hi=disease.symptoms_hi,
    )


def to_disease_detail(disease: Disease, language: str = "pa") -> DiseaseDetailResponse:
    crop = disease.crop
    return DiseaseDetailResponse(
        id=disease.id,
        crop_id=disease.crop_id,
        crop_slug=crop.slug,
        crop_name_en=crop.name_en,
        crop_name_pa=crop.name_pa,
        crop_name_hi=crop.name_hi,
        slug=disease.slug,
        model_label=disease.model_label,
        is_healthy=disease.is_healthy,
        severity_level=disease.severity_level,
        pathogen_name=disease.pathogen_name,
        name_en=disease.name_en,
        name_pa=disease.name_pa,
        name_hi=disease.name_hi,
        symptoms_en=disease.symptoms_en,
        symptoms_pa=disease.symptoms_pa,
        symptoms_hi=disease.symptoms_hi,
        causes_en=disease.causes_en,
        causes_pa=disease.causes_pa,
        causes_hi=disease.causes_hi,
        environmental_conditions_en=disease.environmental_conditions_en,
        environmental_conditions_pa=disease.environmental_conditions_pa,
        environmental_conditions_hi=disease.environmental_conditions_hi,
        reference_sources=disease.reference_sources,
        treatments=[DiseaseTreatmentResponse.model_validate(t) for t in disease.treatments],
        localized_explanation=build_localized_explanation(disease, language),
    )


class DiseaseService:
    def __init__(self, disease_repo: DiseaseRepository) -> None:
        self.disease_repo = disease_repo

    def list_crops(self) -> List[CropResponse]:
        return [CropResponse.model_validate(c) for c in self.disease_repo.list_crops()]

    def list_diseases(
        self,
        crop_slug: Optional[str] = None,
        search: Optional[str] = None,
        include_healthy: bool = True,
    ) -> List[DiseaseDetailResponse]:
        diseases = self.disease_repo.list_diseases(
            crop_slug=crop_slug,
            search=search,
            include_healthy=include_healthy,
        )
        return [to_disease_detail(d) for d in diseases]

    def get_disease(self, disease_id: int, language: str = "pa") -> DiseaseDetailResponse:
        disease = self.disease_repo.get_disease_by_id(disease_id)
        if disease is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Disease record not found.",
            )
        return to_disease_detail(disease, language=language)
