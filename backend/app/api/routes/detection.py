"""Crop disease detection and diagnosis history API routes."""

from __future__ import annotations

from typing import Literal, Optional

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status

from app.api.dependencies import get_current_user, get_detection_controller
from app.controllers.detection_controller import DetectionController
from app.models.user import User
from app.schemas.diagnosis import (
    DiagnosisHistoryResponse,
    DiagnosisResponse,
    OfflineSyncDiagnosisRequest,
)

router = APIRouter(prefix="/detection", tags=["Disease Detection"])


@router.post("/predict", response_model=DiagnosisResponse, status_code=status.HTTP_201_CREATED)
async def predict_disease(
    file: UploadFile = File(...),
    crop_slug: Optional[str] = Form(default=None),
    language: Literal["pa", "hi", "en"] = Form(default="pa"),
    current_user: User = Depends(get_current_user),
    controller: DetectionController = Depends(get_detection_controller),
) -> DiagnosisResponse:
    return await controller.predict(
        user=current_user,
        file=file,
        crop_slug=crop_slug,
        language=language,
    )


@router.post("/sync", response_model=DiagnosisResponse, status_code=status.HTTP_201_CREATED)
def sync_offline_diagnosis(
    payload: OfflineSyncDiagnosisRequest,
    current_user: User = Depends(get_current_user),
    controller: DetectionController = Depends(get_detection_controller),
) -> DiagnosisResponse:
    return controller.sync_offline(user=current_user, payload=payload)


@router.get("/history", response_model=DiagnosisHistoryResponse)
def get_detection_history(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    crop_slug: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    controller: DetectionController = Depends(get_detection_controller),
) -> DiagnosisHistoryResponse:
    return controller.history(
        user=current_user,
        limit=limit,
        offset=offset,
        crop_slug=crop_slug,
    )


@router.get("/{diagnosis_id}", response_model=DiagnosisResponse)
def get_detection_detail(
    diagnosis_id: int,
    language: Optional[Literal["pa", "hi", "en"]] = Query(default=None),
    current_user: User = Depends(get_current_user),
    controller: DetectionController = Depends(get_detection_controller),
) -> DiagnosisResponse:
    return controller.get_detail(
        user=current_user,
        diagnosis_id=diagnosis_id,
        language=language,
    )
