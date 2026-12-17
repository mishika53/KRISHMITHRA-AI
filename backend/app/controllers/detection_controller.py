"""Disease detection controller."""

from __future__ import annotations

from typing import Optional

from fastapi import UploadFile

from app.core.config import get_settings
from app.models.user import User
from app.schemas.diagnosis import (
    DiagnosisHistoryResponse,
    DiagnosisResponse,
    OfflineSyncDiagnosisRequest,
)
from app.services.diagnosis_service import DiagnosisService
from app.utils.image_validation import validate_and_read_image


class DetectionController:
    def __init__(self, service: DiagnosisService) -> None:
        self.service = service
        self.settings = get_settings()

    async def predict(
        self,
        user: User,
        file: UploadFile,
        crop_slug: Optional[str],
        language: str,
    ) -> DiagnosisResponse:
        image_bytes, ext = await validate_and_read_image(file, self.settings.max_image_size_bytes)
        return self.service.detect_and_save(
            user=user,
            image_bytes=image_bytes,
            ext=ext,
            crop_slug=crop_slug,
            language=language,
        )

    def sync_offline(self, user: User, payload: OfflineSyncDiagnosisRequest) -> DiagnosisResponse:
        return self.service.sync_offline_diagnosis(user=user, payload=payload)

    def history(
        self,
        user: User,
        limit: int,
        offset: int,
        crop_slug: Optional[str],
    ) -> DiagnosisHistoryResponse:
        return self.service.get_history(user=user, limit=limit, offset=offset, crop_slug=crop_slug)

    def get_detail(self, user: User, diagnosis_id: int, language: Optional[str]) -> DiagnosisResponse:
        return self.service.get_diagnosis(user=user, diagnosis_id=diagnosis_id, language=language)
