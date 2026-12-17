"""AI Farming Assistant schemas."""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=2000)
    language: Literal["pa", "hi", "en"] = "pa"
    session_id: Optional[int] = None
    diagnosis_id: Optional[int] = None
    crop_slug: Optional[str] = None


class AssistantMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    referenced_disease_slugs: List[str] = Field(default_factory=list)
    provider: Optional[str] = None
    created_at: datetime


class AssistantChatResponse(BaseModel):
    session_id: int
    language: str
    reply: str
    provider: str
    referenced_diseases: List[str] = Field(default_factory=list)
    disclaimer: str
    messages: List[AssistantMessageResponse]


class ChatSessionSummary(BaseModel):
    id: int
    title: str
    language: str
    diagnosis_id: Optional[int] = None
    updated_at: datetime
