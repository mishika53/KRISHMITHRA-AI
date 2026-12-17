"""Disease and crop knowledge base API routes."""

from __future__ import annotations

from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_disease_controller
from app.controllers.disease_controller import DiseaseController
from app.schemas.crop import CropResponse
from app.schemas.disease import DiseaseDetailResponse

router = APIRouter(tags=["Disease Knowledge Base"])


@router.get("/crops", response_model=List[CropResponse])
def list_crops(
    controller: DiseaseController = Depends(get_disease_controller),
) -> List[CropResponse]:
    return controller.list_crops()


@router.get("/diseases", response_model=List[DiseaseDetailResponse])
def list_diseases(
    crop_slug: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    include_healthy: bool = Query(default=True),
    controller: DiseaseController = Depends(get_disease_controller),
) -> List[DiseaseDetailResponse]:
    return controller.list_diseases(
        crop_slug=crop_slug,
        search=search,
        include_healthy=include_healthy,
    )


@router.get("/diseases/{disease_id}", response_model=DiseaseDetailResponse)
def get_disease(
    disease_id: int,
    language: Literal["pa", "hi", "en"] = Query(default="pa"),
    controller: DiseaseController = Depends(get_disease_controller),
) -> DiseaseDetailResponse:
    return controller.get_disease(disease_id=disease_id, language=language)
