"""Farmer dashboard analytics schemas."""

from __future__ import annotations

from typing import List

from pydantic import BaseModel

from app.schemas.diagnosis import DiagnosisResponse


class FrequentDiseaseStat(BaseModel):
    disease_slug: str
    name_en: str
    name_pa: str
    name_hi: str
    crop_slug: str
    count: int


class CropDistributionStat(BaseModel):
    crop_slug: str
    name_en: str
    name_pa: str
    name_hi: str
    count: int


class DashboardStatsResponse(BaseModel):
    total_diagnoses: int
    healthy_count: int
    diseased_count: int
    uncertain_count: int
    frequent_diseases: List[FrequentDiseaseStat]
    crop_distribution: List[CropDistributionStat]
    recent_diagnoses: List[DiagnosisResponse]
