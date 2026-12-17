# KrishiMitra AI — AI-Powered Crop Disease Detection & Farming Assistant

KrishiMitra AI is a production-style, offline-capable agricultural technology platform designed for Indian farmers, with an initial focus on Punjab (**Wheat**, **Rice/Paddy**, **Cotton**, and **Mustard**).

It combines a **FastAPI + MySQL** backend, a **PyTorch -> ONNX Runtime** computer vision pipeline (running both server-side and in-browser offline via **ONNX Runtime Web**), a **PAU/ICAR-verified** multilingual disease knowledge base (**Punjabi Gurmukhi**, **Hindi**, **English**), and a **grounded AI Farming Assistant**.

---

## Key Capabilities

- **Real Computer Vision Pipeline (`ml/`)**: Transfer-learning ready `MobileNetV3-Small` / `EfficientNet-B0` PyTorch pipeline exported to ONNX (`opset 17`) with identical preprocessing in Python and TypeScript.
- **Strict Low-Confidence Guard**: Predictions below the confidence threshold (`0.65`) never present a fake diagnosis and instruct the farmer to upload a clearer photo or consult an agricultural expert.
- **Verified PAU / ICAR Knowledge Base**: Normalized MySQL database seeded with verified symptoms, causes, weather conditions, cultural treatments, and prevention steps — never inventing pesticide names or chemical dosages.
- **True Offline & Low-Bandwidth PWA**:
  - Client-side image compression before upload (`canvas` resize + JPEG compression).
  - Service Worker (`vite-plugin-pwa` + Workbox `injectManifest`) precaching app shell, ONNX model, and WASM runtime (`/ort/`).
  - IndexedDB local storage for offline diagnosis history, cached disease guides, and automatic sync (`POST /api/detection/sync`) upon reconnection.
  - On-device browser inference via `onnxruntime-web` when offline.
- **Grounded Multilingual AI Assistant**: Configurable LLM integration (`openai`, `openai_compatible`, `gemini`, or `grounded_fallback`) using verified MySQL records as its strict knowledge source in `ਪੰਜਾਬੀ`, `हिन्दी`, and `English`.
- **Farmer Dashboard & PDF Reports**: Visual analytics charts, history filtering, and offline-ready PDF report downloads.

---

## Project Structure

```text
KRISHIMITRA-AI/
├── backend/                  # FastAPI + SQLAlchemy + Alembic + Pytest
│   ├── alembic/              # Database schema migrations (MySQL 8.0)
│   ├── app/
│   │   ├── api/              # Route definitions & auth/controller dependencies
│   │   ├── controllers/      # Request validation & response orchestration
│   │   ├── core/             # Config, DB engine, bcrypt/JWT security, rate limiter
│   │   ├── db/               # Idempotent PAU/ICAR multilingual seed script
│   │   ├── models/           # 7 normalized SQLAlchemy ORM tables
│   │   ├── repositories/     # Data-access layer
│   │   ├── schemas/          # Pydantic v2 contracts
│   │   ├── services/         # Auth, inference, diagnosis, grounded LLM, dashboard
│   │   └── utils/            # Image MIME/dimension/size validation
│   └── tests/                # Pytest integration & unit test suite
├── frontend/                 # React + TypeScript + Vite + Tailwind + PWA
│   ├── public/
│   │   ├── icons/            # PWA app icons
│   │   ├── models/           # Synced ONNX model & class labels for offline mode
│   │   └── ort/              # Local ONNX Runtime Web WASM assets
│   └── src/
│       ├── components/       # Navbar, ProtectedRoute, Charts, Skeletons
│       ├── context/          # Auth, Language (pa/hi/en), Toast providers
│       ├── db/               # IndexedDB offline store & sync queue
│       ├── i18n/             # Modular pa.ts, hi.ts, en.ts dictionaries
│       ├── ml/               # Browser ONNX Runtime Web classifier
│       ├── pages/            # All 10 required farmer-facing pages
│       ├── services/         # Typed Axios API client
│       └── utils/            # Image compression & PDF report generator
├── ml/                       # PyTorch training, ONNX export & inference
│   ├── datasets/             # PlantVillage / Punjab crop dataset instructions
│   ├── inference/            # Shared preprocessing & CropDiseasePredictor
│   ├── models/               # Exported ONNX model, labels, and metadata
│   └── training/             # Transfer learning & ONNX export scripts
├── docs/                     # Architecture, API, Deployment, ML Pipeline docs
├── docker-compose.yml        # Local MySQL 8.0 container
└── .env.example              # Environment configuration template
```

---

## Local Setup (Windows & macOS/Linux)

### 1. Configure Environment
Copy `.env.example` to `.env` and update secrets/credentials as needed:
```powershell
Copy-Item .env.example .env
```

### 2. Start MySQL Database
Using Docker:
```powershell
docker compose up -d mysql
```
*(For quick local experimentation without MySQL running, you may temporarily set `DATABASE_URL=sqlite:///./krishimitra_dev.db` in `.env`.)*

### 3. Setup Python Environment & Export Pretrained ONNX Model
```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt -r ml\requirements.txt
.venv\Scripts\python.exe -m ml.training.export_onnx
```
This downloads official `torchvision` ImageNet-1K pretrained `MobileNetV3-Small` weights, exports `ml/models/krishimitra_crop_disease.onnx`, verifies ONNX parity, and copies the model to `frontend/public/models/`.
See [docs/ML_PIPELINE.md](docs/ML_PIPELINE.md) to fine-tune on PlantVillage + Punjab crop datasets.

### 4. Run Database Migrations & Start Backend
```powershell
cd backend
..\.venv\Scripts\alembic.exe upgrade head
..\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```
API Swagger docs: `http://localhost:8000/docs`

### 5. Install & Start Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Running Tests

### Backend (`pytest`)
```powershell
.venv\Scripts\python.exe -m pytest backend\tests -v
```

### Frontend (`vitest` & production PWA build)
```powershell
cd frontend
npm test
npm run build
```

---

## Additional Documentation
- [System Architecture](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [ML Pipeline & Fine-Tuning](docs/ML_PIPELINE.md)
- [Production Deployment (Vercel + Render + MySQL)](docs/DEPLOYMENT.md)
