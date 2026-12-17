# KrishiMitra AI — System Architecture & Implementation Plan

## 1. Architectural Overview

KrishiMitra AI is a mobile-first, multilingual, offline-capable agricultural intelligence platform built for Indian farmers with an initial focus on Punjab's core crops: **Wheat**, **Rice (Paddy)**, **Cotton**, and **Mustard**.

The system uses a clean three-tier decoupled architecture:

1. **Frontend (React + TypeScript + Vite + PWA + ONNX Runtime Web)**
   - Mobile-first interface styled with Forest Green (`#166534`), Light Green (`#DCFCE7`), Off-White (`#F8FAF7`), and Accent Yellow (`#EAB308`).
   - Full trilingual localization (`pa` Punjabi Gurmukhi, `hi` Hindi, `en` English) stored in modular dictionary files.
   - Client-side image compression before upload to minimize rural 2G/3G bandwidth consumption.
   - IndexedDB local store + Service Worker precaching for offline access to verified disease knowledge, previous diagnosis history, and queued sync.
   - Browser-side ONNX Runtime Web inference (`/models/krishimitra_crop_disease.onnx`) when offline, using the exact same preprocessing and confidence threshold as the backend.

2. **Backend (Python + FastAPI + SQLAlchemy + MySQL + ONNX Runtime)**
   - Layered Clean Architecture:
     - `api/routes` (HTTP routing & OpenAPI contracts)
     - `controllers` (request orchestration & HTTP response mapping)
     - `services` (business logic, ML inference, LLM grounding, stats)
     - `repositories` (SQLAlchemy ORM data access)
     - `models` (normalized MySQL entities)
     - `schemas` (Pydantic v2 validation & serialization)
     - `core` (configuration, security/JWT, rate limiting, logging)
   - Security: PBKDF2/bcrypt password hashing, JWT Bearer authentication, strict image magic-byte & file-size validation, CORS policy, sliding-window rate limiting, zero secrets in client bundles.

3. **AI/ML Pipeline (`ml/`)**
   - PyTorch transfer-learning pipeline (`MobileNetV3-Small` backbone) designed for PlantVillage + Punjab-specific agricultural leaf datasets.
   - ONNX export pipeline (`opset 17`) producing a unified lightweight model (`~6-10 MB`) shared between FastAPI (`onnxruntime`) and the PWA (`onnxruntime-web`).
   - Strict confidence gating (`ML_CONFIDENCE_THRESHOLD=0.65`): uncertain inputs never return a fake diagnosis and instead prompt the farmer to retake a clearer photo or consult an agricultural expert (PAU/KVK).
   - Verified Knowledge-Grounded LLM Assistant: retrieves verified PAU/ICAR disease entries from MySQL and passes them as strict context to a configurable LLM provider (`openai`, `openai_compatible`, `gemini`, or `grounded_fallback`), forbidding invented chemical names or dosages.

## 2. Data Model (Normalized MySQL Schema)

- `users`: Farmer profile (full name, phone/email, password hash, district, preferred language, role).
- `crops`: Supported crops (`wheat`, `rice`, `cotton`, `mustard`) with localized names and descriptions.
- `diseases`: Canonical disease records linked to `crops`, localized names, class label key, symptoms, causes, environmental conditions, severity, and credible source citations (PAU, ICAR).
- `disease_treatments`: Normalized treatment, prevention, and farmer precaution steps per disease in `en`, `pa`, and `hi`, explicitly noting when KVK/PAU expert consultation is required.
- `diagnoses`: Saved detection events (user, crop, disease, image reference, predicted label, confidence score, uncertainty flag, inference mode `online`/`offline`, language, localized summary).
- `chat_sessions` & `chat_messages`: Conversational assistant threads linked to users and optional diagnosis context.

## 3. Phased Implementation Plan

- **Phase 1**: Architecture analysis, database schema design, and project blueprint.
- **Phase 2**: Workspace scaffolding (`frontend/`, `backend/`, `ml/`, `docs/`), environment configuration, and dependency installation.
- **Phase 3**: ML transfer-learning pipeline (`MobileNetV3-Small`), real pretrained weight loading, ONNX export, and preprocessing parity module.
- **Phase 4**: FastAPI backend, MySQL SQLAlchemy models, Alembic migrations, PAU/ICAR seed dataset, JWT auth, image validation, and ONNX inference API.
- **Phase 5**: Grounded multilingual AI Farming Assistant service and Dashboard analytics API.
- **Phase 6**: Responsive React + TypeScript + Tailwind frontend with 10 required pages and `pa`/`hi`/`en` localization.
- **Phase 7**: PWA service worker, IndexedDB offline cache, client-side image compression, offline `onnxruntime-web` inference, and PDF report export.
- **Phase 8**: Comprehensive backend (`pytest`) and frontend (`vitest`) test suites, end-to-end verification, and deployment documentation.
