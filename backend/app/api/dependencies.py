"""FastAPI dependency injection providers for authentication and controllers."""

from __future__ import annotations

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.controllers.assistant_controller import AssistantController
from app.controllers.auth_controller import AuthController
from app.controllers.dashboard_controller import DashboardController
from app.controllers.detection_controller import DetectionController
from app.controllers.disease_controller import DiseaseController
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User
from app.repositories.chat_repo import ChatRepository
from app.repositories.diagnosis_repo import DiagnosisRepository
from app.repositories.disease_repo import DiseaseRepository
from app.repositories.user_repo import UserRepository
from app.services.assistant_service import AssistantService
from app.services.auth_service import AuthService
from app.services.dashboard_service import DashboardService
from app.services.diagnosis_service import DiagnosisService
from app.services.disease_service import DiseaseService
from app.services.inference_service import InferenceService

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub", ""))
    except (jwt.PyJWTError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = UserRepository(db).get_by_id(user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive.",
        )
    return user


def get_auth_controller(db: Session = Depends(get_db)) -> AuthController:
    return AuthController(AuthService(UserRepository(db)))


def get_disease_controller(db: Session = Depends(get_db)) -> DiseaseController:
    return DiseaseController(DiseaseService(DiseaseRepository(db)))


def get_detection_controller(db: Session = Depends(get_db)) -> DetectionController:
    return DetectionController(
        DiagnosisService(
            diagnosis_repo=DiagnosisRepository(db),
            disease_repo=DiseaseRepository(db),
            inference_service=InferenceService(),
        )
    )


def get_assistant_controller(db: Session = Depends(get_db)) -> AssistantController:
    return AssistantController(
        AssistantService(
            chat_repo=ChatRepository(db),
            disease_repo=DiseaseRepository(db),
            diagnosis_repo=DiagnosisRepository(db),
        )
    )


def get_dashboard_controller(db: Session = Depends(get_db)) -> DashboardController:
    diagnosis_repo = DiagnosisRepository(db)
    diagnosis_service = DiagnosisService(
        diagnosis_repo=diagnosis_repo,
        disease_repo=DiseaseRepository(db),
        inference_service=InferenceService(),
    )
    return DashboardController(DashboardService(diagnosis_repo, diagnosis_service))
