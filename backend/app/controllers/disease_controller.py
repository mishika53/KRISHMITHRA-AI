"""Crop and disease knowledge base controller."""

from __future__ import annotations

from typing import List, Optional

from app.schemas.crop import CropResponse
from app.schemas.disease import DiseaseDetailResponse
from app.services.disease_service import DiseaseService


class DiseaseController:
    def __init__(self, service: DiseaseService) -> None:
        self.service = service

    def list_crops(self) -> List[CropResponse]:
        return self.service.list_crops()

    def list_diseases(
        self,
        crop_slug: Optional[str],
        search: Optional[str],
        include_healthy: bool,
    ) -> List[DiseaseDetailResponse]:
        return self.service.list_diseases(
            crop_slug=crop_slug,
            search=search,
            include_healthy=include_healthy,
        )

    def get_disease(self, disease_id: int, language: str) -> DiseaseDetailResponse:
        return self.service.get_disease(disease_id=disease_id, language=language)
