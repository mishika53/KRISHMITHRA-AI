"""Farmer dashboard statistics aggregation service."""

from __future__ import annotations

from collections import Counter
from typing import Dict

from app.models.user import User
from app.repositories.diagnosis_repo import DiagnosisRepository
from app.schemas.dashboard import (
    CropDistributionStat,
    DashboardStatsResponse,
    FrequentDiseaseStat,
)
from app.services.diagnosis_service import DiagnosisService


class DashboardService:
    def __init__(
        self,
        diagnosis_repo: DiagnosisRepository,
        diagnosis_service: DiagnosisService,
    ) -> None:
        self.diagnosis_repo = diagnosis_repo
        self.diagnosis_service = diagnosis_service

    def get_stats(self, user: User) -> DashboardStatsResponse:
        records, total = self.diagnosis_repo.list_for_user(user_id=user.id, limit=500, offset=0)

        healthy_count = 0
        diseased_count = 0
        uncertain_count = 0
        disease_counter: Counter = Counter()
        disease_meta: Dict[str, dict] = {}
        crop_counter: Counter = Counter()
        crop_meta: Dict[str, dict] = {}

        for rec in records:
            if rec.crop:
                c_slug = rec.crop.slug
                crop_counter[c_slug] += 1
                crop_meta[c_slug] = {
                    "name_en": rec.crop.name_en,
                    "name_pa": rec.crop.name_pa,
                    "name_hi": rec.crop.name_hi,
                }

            if not rec.is_confident:
                uncertain_count += 1
                continue

            if rec.is_healthy:
                healthy_count += 1
            else:
                diseased_count += 1
                if rec.disease:
                    d_slug = rec.disease.slug
                    disease_counter[d_slug] += 1
                    disease_meta[d_slug] = {
                        "name_en": rec.disease.name_en,
                        "name_pa": rec.disease.name_pa,
                        "name_hi": rec.disease.name_hi,
                        "crop_slug": rec.disease.crop.slug if rec.disease.crop else "",
                    }

        frequent_diseases = [
            FrequentDiseaseStat(
                disease_slug=slug,
                count=count,
                **disease_meta[slug],
            )
            for slug, count in disease_counter.most_common(5)
        ]

        crop_distribution = [
            CropDistributionStat(
                crop_slug=slug,
                count=count,
                **crop_meta[slug],
            )
            for slug, count in crop_counter.most_common()
        ]

        recent = [self.diagnosis_service._to_response(r, r.language) for r in records[:5]]

        return DashboardStatsResponse(
            total_diagnoses=total,
            healthy_count=healthy_count,
            diseased_count=diseased_count,
            uncertain_count=uncertain_count,
            frequent_diseases=frequent_diseases,
            crop_distribution=crop_distribution,
            recent_diagnoses=recent,
        )
