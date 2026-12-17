"""Crop and Disease repository for verified PAU/ICAR knowledge base queries."""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.models.crop import Crop
from app.models.disease import Disease


class DiseaseRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_crops(self) -> List[Crop]:
        return self.db.query(Crop).order_by(Crop.id.asc()).all()

    def get_crop_by_slug(self, slug: str) -> Optional[Crop]:
        return self.db.query(Crop).filter(Crop.slug == slug.lower()).first()

    def list_diseases(
        self,
        crop_slug: Optional[str] = None,
        search: Optional[str] = None,
        include_healthy: bool = True,
    ) -> List[Disease]:
        query = (
            self.db.query(Disease)
            .options(joinedload(Disease.crop), joinedload(Disease.treatments))
            .join(Crop, Disease.crop_id == Crop.id)
        )
        if crop_slug:
            query = query.filter(Crop.slug == crop_slug.lower())
        if not include_healthy:
            query = query.filter(Disease.is_healthy.is_(False))
        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    Disease.name_en.ilike(term),
                    Disease.name_pa.ilike(term),
                    Disease.name_hi.ilike(term),
                    Disease.symptoms_en.ilike(term),
                    Disease.symptoms_pa.ilike(term),
                    Disease.symptoms_hi.ilike(term),
                    Crop.name_en.ilike(term),
                )
            )
        return query.order_by(Crop.id.asc(), Disease.is_healthy.asc(), Disease.id.asc()).all()

    def get_disease_by_id(self, disease_id: int) -> Optional[Disease]:
        return (
            self.db.query(Disease)
            .options(joinedload(Disease.crop), joinedload(Disease.treatments))
            .filter(Disease.id == disease_id)
            .first()
        )

    def get_disease_by_slug(self, slug: str) -> Optional[Disease]:
        return (
            self.db.query(Disease)
            .options(joinedload(Disease.crop), joinedload(Disease.treatments))
            .filter(Disease.slug == slug)
            .first()
        )

    def get_disease_by_model_label(self, model_label: str) -> Optional[Disease]:
        return (
            self.db.query(Disease)
            .options(joinedload(Disease.crop), joinedload(Disease.treatments))
            .filter(Disease.model_label == model_label)
            .first()
        )
