"""Crop schemas."""

from __future__ import annotations

from pydantic import BaseModel


class CropResponse(BaseModel):
    id: int
    slug: str
    name_en: str
    name_pa: str
    name_hi: str
    scientific_name: str
    season: str
    description_en: str
    description_pa: str
    description_hi: str

    model_config = {"from_attributes": True}
