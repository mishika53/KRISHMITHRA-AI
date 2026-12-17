"""Diagnosis ORM model storing farmer leaf scan records and predictions."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Diagnosis(Base):
    __tablename__ = "diagnoses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    crop_id: Mapped[Optional[int]] = mapped_column(ForeignKey("crops.id", ondelete="SET NULL"), index=True, nullable=True)
    disease_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("diseases.id", ondelete="SET NULL"), index=True, nullable=True
    )

    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    predicted_label: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    is_confident: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_healthy: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    inference_mode: Mapped[str] = mapped_column(String(30), default="online", nullable=False)
    language: Mapped[str] = mapped_column(String(10), default="pa", nullable=False)
    top_predictions_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    summary_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True, nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="diagnoses")
    crop: Mapped[Optional["Crop"]] = relationship("Crop", back_populates="diagnoses")
    disease: Mapped[Optional["Disease"]] = relationship("Disease", back_populates="diagnoses")
