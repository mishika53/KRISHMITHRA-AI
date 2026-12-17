"""Diagnosis repository for storing and querying farmer scan history."""

from __future__ import annotations

from typing import List, Optional, Tuple

from sqlalchemy.orm import Session, joinedload

from app.models.crop import Crop
from app.models.diagnosis import Diagnosis
from app.models.disease import Disease


class DiagnosisRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, diagnosis: Diagnosis) -> Diagnosis:
        self.db.add(diagnosis)
        self.db.commit()
        self.db.refresh(diagnosis)
        return self.get_by_id_for_user(diagnosis.id, diagnosis.user_id) or diagnosis

    def get_by_id_for_user(self, diagnosis_id: int, user_id: int) -> Optional[Diagnosis]:
        return (
            self.db.query(Diagnosis)
            .options(
                joinedload(Diagnosis.crop),
                joinedload(Diagnosis.disease).joinedload(Disease.crop),
                joinedload(Diagnosis.disease).joinedload(Disease.treatments),
            )
            .filter(Diagnosis.id == diagnosis_id, Diagnosis.user_id == user_id)
            .first()
        )

    def list_for_user(
        self,
        user_id: int,
        limit: int = 50,
        offset: int = 0,
        crop_slug: Optional[str] = None,
    ) -> Tuple[List[Diagnosis], int]:
        base = self.db.query(Diagnosis).filter(Diagnosis.user_id == user_id)
        if crop_slug:
            base = base.join(Crop, Diagnosis.crop_id == Crop.id).filter(Crop.slug == crop_slug.lower())

        total = base.count()
        items = (
            base.options(
                joinedload(Diagnosis.crop),
                joinedload(Diagnosis.disease).joinedload(Disease.crop),
                joinedload(Diagnosis.disease).joinedload(Disease.treatments),
            )
            .order_by(Diagnosis.created_at.desc(), Diagnosis.id.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return items, total
