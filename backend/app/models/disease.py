"""Disease and DiseaseTreatment ORM models with verified multilingual PAU/ICAR data."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Disease(Base):
    __tablename__ = "diseases"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    crop_id: Mapped[int] = mapped_column(ForeignKey("crops.id", ondelete="CASCADE"), index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    model_label: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    is_healthy: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    severity_level: Mapped[str] = mapped_column(String(30), default="moderate", nullable=False)
    pathogen_name: Mapped[str] = mapped_column(String(180), nullable=False, default="")

    name_en: Mapped[str] = mapped_column(String(180), nullable=False)
    name_pa: Mapped[str] = mapped_column(String(180), nullable=False)
    name_hi: Mapped[str] = mapped_column(String(180), nullable=False)

    symptoms_en: Mapped[str] = mapped_column(Text, nullable=False)
    symptoms_pa: Mapped[str] = mapped_column(Text, nullable=False)
    symptoms_hi: Mapped[str] = mapped_column(Text, nullable=False)

    causes_en: Mapped[str] = mapped_column(Text, nullable=False)
    causes_pa: Mapped[str] = mapped_column(Text, nullable=False)
    causes_hi: Mapped[str] = mapped_column(Text, nullable=False)

    environmental_conditions_en: Mapped[str] = mapped_column(Text, nullable=False)
    environmental_conditions_pa: Mapped[str] = mapped_column(Text, nullable=False)
    environmental_conditions_hi: Mapped[str] = mapped_column(Text, nullable=False)

    reference_sources: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    crop: Mapped["Crop"] = relationship("Crop", back_populates="diseases")
    treatments: Mapped[List["DiseaseTreatment"]] = relationship(
        "DiseaseTreatment",
        back_populates="disease",
        cascade="all, delete-orphan",
        order_by="DiseaseTreatment.step_order",
    )
    diagnoses: Mapped[List["Diagnosis"]] = relationship("Diagnosis", back_populates="disease")


class DiseaseTreatment(Base):
    __tablename__ = "disease_treatments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    disease_id: Mapped[int] = mapped_column(ForeignKey("diseases.id", ondelete="CASCADE"), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)  # treatment | prevention | precaution
    step_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    content_en: Mapped[str] = mapped_column(Text, nullable=False)
    content_pa: Mapped[str] = mapped_column(Text, nullable=False)
    content_hi: Mapped[str] = mapped_column(Text, nullable=False)

    requires_expert_consultation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    source_reference: Mapped[str] = mapped_column(String(255), nullable=False)

    disease: Mapped["Disease"] = relationship("Disease", back_populates="treatments")
