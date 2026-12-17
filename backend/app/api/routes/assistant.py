"""AI Farming Assistant API routes."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends

from app.api.dependencies import get_assistant_controller, get_current_user
from app.controllers.assistant_controller import AssistantController
from app.models.user import User
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ChatSessionSummary,
)

router = APIRouter(prefix="/assistant", tags=["AI Farming Assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(
    payload: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    controller: AssistantController = Depends(get_assistant_controller),
) -> AssistantChatResponse:
    return await controller.chat(user=current_user, payload=payload)


@router.get("/sessions", response_model=List[ChatSessionSummary])
def list_chat_sessions(
    current_user: User = Depends(get_current_user),
    controller: AssistantController = Depends(get_assistant_controller),
) -> List[ChatSessionSummary]:
    return controller.list_sessions(user=current_user)
