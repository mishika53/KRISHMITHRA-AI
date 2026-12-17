"""Crop disease diagnosis orchestration service."""

from __future__ import annotations

import json
from typing import Optional

from fastapi import HTTPException, status

from app.models.diagnosis import Diagnosis
from app.models.user import User
from app.repositories.diagnosis_repo import DiagnosisRepository
from app.repositories.disease_repo import DiseaseRepository
from app.schemas.diagnosis import (
    DiagnosisHistoryResponse,
    DiagnosisResponse,
    OfflineSyncDiagnosisRequest,
    PredictionCandidateSchema,
)
from app.services.disease_service import build_localized_explanation, to_disease_detail
from app.services.inference_service import InferenceService

LOW_CONFIDENCE_MESSAGES = {
    "en": "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.",
    "pa": "ਬਿਮਾਰੀ ਦੀ ਪੱਕੀ ਪਛਾਣ ਨਹੀਂ ਹੋ ਸਕੀ। ਕਿਰਪਾ ਕਰਕੇ ਸਾਫ਼ ਫੋਟੋ ਅਪਲੋਡ ਕਰੋ ਜਾਂ ਖੇਤੀਬਾੜੀ ਮਾਹਿਰ ਨਾਲ ਸਲਾਹ ਕਰੋ। (Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.)",
    "hi": "रोग की सटीक पहचान नहीं हो सकी। कृपया एक स्पष्ट तस्वीर अपलोड करें या कृषि विशेषज्ञ से सलाह लें। (Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.)",
}


class DiagnosisService:
    def __init__(
        self,
        diagnosis_repo: DiagnosisRepository,
        disease_repo: DiseaseRepository,
        inference_service: InferenceService,
    ) -> None:
        self.diagnosis_repo = diagnosis_repo
        self.disease_repo = disease_repo
        self.inference_service = inference_service

    def detect_and_save(
        self,
        user: User,
        image_bytes: bytes,
        ext: str,
        crop_slug: Optional[str] = None,
        language: str = "pa",
    ) -> DiagnosisResponse:
        lang = language if language in ("pa", "hi", "en") else "pa"
        image_url = self.inference_service.save_uploaded_image(image_bytes, ext)

        try:
            result = self.inference_service.run_inference(image_bytes=image_bytes, crop_slug=crop_slug)
        except FileNotFoundError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc

        top_preds = [
            PredictionCandidateSchema(
                label=c.label,
                crop=c.crop,
                disease_slug=c.disease_slug,
                display_name=c.display_name,
                confidence=round(c.confidence, 4),
                is_healthy=c.is_healthy,
            )
            for c in result.top_k
        ]

        matched_disease = None
        matched_crop = self.disease_repo.get_crop_by_slug(crop_slug) if crop_slug and crop_slug != "auto" else None
        confidence_score = round(result.top_prediction.confidence, 4) if result.top_prediction else 0.0
        predicted_label = result.top_prediction.label if result.top_prediction else None
        is_healthy = False
        summary_text = LOW_CONFIDENCE_MESSAGES[lang]

        if result.is_confident and result.top_prediction is not None:
            matched_disease = self.disease_repo.get_disease_by_model_label(result.top_prediction.label)
            if matched_disease is not None:
                matched_crop = matched_disease.crop
                is_healthy = matched_disease.is_healthy
                summary_text = build_localized_explanation(matched_disease, lang)

        record = Diagnosis(
            user_id=user.id,
            crop_id=matched_crop.id if matched_crop else None,
            disease_id=matched_disease.id if matched_disease else None,
            image_url=image_url,
            predicted_label=predicted_label if result.is_confident else None,
            confidence_score=confidence_score,
            is_confident=result.is_confident,
            is_healthy=is_healthy,
            inference_mode="online",
            language=lang,
            top_predictions_json=json.dumps([p.model_dump() for p in top_preds]),
            summary_text=summary_text,
        )
        saved = self.diagnosis_repo.create(record)
        return self._to_response(saved, lang)

    def sync_offline_diagnosis(self, user: User, payload: OfflineSyncDiagnosisRequest) -> DiagnosisResponse:
        lang = payload.language
        matched_disease = None
        matched_crop = self.disease_repo.get_crop_by_slug(payload.crop_slug) if payload.crop_slug else None
        is_healthy = payload.is_healthy
        summary_text = LOW_CONFIDENCE_MESSAGES[lang]

        if payload.is_confident and payload.predicted_label:
            matched_disease = self.disease_repo.get_disease_by_model_label(payload.predicted_label)
            if matched_disease is not None:
                matched_crop = matched_disease.crop
                is_healthy = matched_disease.is_healthy
                summary_text = build_localized_explanation(matched_disease, lang)

        record = Diagnosis(
            user_id=user.id,
            crop_id=matched_crop.id if matched_crop else None,
            disease_id=matched_disease.id if matched_disease else None,
            image_url=payload.image_reference,
            predicted_label=payload.predicted_label if payload.is_confident else None,
            confidence_score=round(payload.confidence_score, 4),
            is_confident=payload.is_confident,
            is_healthy=is_healthy,
            inference_mode="offline_synced",
            language=lang,
            top_predictions_json=json.dumps([p.model_dump() for p in payload.top_predictions]),
            summary_text=summary_text,
        )
        saved = self.diagnosis_repo.create(record)
        return self._to_response(saved, lang)

    def get_history(
        self,
        user: User,
        limit: int = 50,
        offset: int = 0,
        crop_slug: Optional[str] = None,
    ) -> DiagnosisHistoryResponse:
        items, total = self.diagnosis_repo.list_for_user(
            user_id=user.id,
            limit=limit,
            offset=offset,
            crop_slug=crop_slug,
        )
        return DiagnosisHistoryResponse(
            items=[self._to_response(item, item.language) for item in items],
            total=total,
        )

    def get_diagnosis(self, user: User, diagnosis_id: int, language: Optional[str] = None) -> DiagnosisResponse:
        record = self.diagnosis_repo.get_by_id_for_user(diagnosis_id, user.id)
        if record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Diagnosis report not found.",
            )
        return self._to_response(record, language or record.language)

    def _to_response(self, record: Diagnosis, language: str) -> DiagnosisResponse:
        try:
            parsed_top = [PredictionCandidateSchema(**p) for p in json.loads(record.top_predictions_json or "[]")]
        except (ValueError, TypeError):
            parsed_top = []

        disease_detail = to_disease_detail(record.disease, language) if record.disease else None
        low_conf_msg = None if record.is_confident else LOW_CONFIDENCE_MESSAGES.get(language, LOW_CONFIDENCE_MESSAGES["en"])

        return DiagnosisResponse(
            id=record.id,
            user_id=record.user_id,
            crop_id=record.crop_id,
            disease_id=record.disease_id,
            image_url=record.image_url,
            predicted_label=record.predicted_label,
            confidence_score=record.confidence_score,
            is_confident=record.is_confident,
            is_healthy=record.is_healthy,
            inference_mode=record.inference_mode,
            language=record.language,
            summary_text=record.summary_text,
            low_confidence_message=low_conf_msg,
            top_predictions=parsed_top,
            disease=disease_detail,
            created_at=record.created_at,
        )
