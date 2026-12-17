# KrishiMitra AI — Deployment Guide

## 1. MySQL Database (Hosted or Docker)
Option A — Local Docker MySQL 8.0:
```bash
docker compose up -d mysql
```
Option B — Hosted MySQL (Railway, PlanetScale/Aiven/RDS):
1. Create a MySQL 8.0 database with `utf8mb4` character set (required for Punjabi Gurmukhi and Hindi Devanagari).
2. Set `DATABASE_URL=mysql+pymysql://<user>:<password>@<host>:<port>/<db>` in your backend environment.
3. Run migrations:
   ```bash
   cd backend
   alembic upgrade head
   ```

## 2. Backend Deployment (Render / Railway / Fly.io)
- Root directory: repository root (so `ml/` and `backend/` are both present) or configure `PYTHONPATH`.
- Build Command:
  ```bash
  pip install -r backend/requirements.txt && pip install onnxruntime pillow numpy
  ```
- Start Command:
  ```bash
  uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT
  ```
- Required Environment Variables:
  - `DATABASE_URL`
  - `JWT_SECRET_KEY` (64+ char random secret)
  - `CORS_ORIGINS` (your Vercel frontend URL, e.g., `https://krishimitra-ai.vercel.app`)
  - `ML_MODEL_PATH=../ml/models/krishimitra_crop_disease.onnx` (or `ml/models/...` relative to working dir)
  - `ML_LABELS_PATH=../ml/models/class_labels.json`
  - `ML_CONFIDENCE_THRESHOLD=0.65`
  - `LLM_PROVIDER` (`openai`, `openai_compatible`, `gemini`, or `grounded_fallback`)
  - `LLM_API_KEY` (server-side secret only)

## 3. Frontend Deployment (Vercel)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables:
  - `VITE_API_BASE_URL=https://<your-backend-domain>/api`
  - `VITE_MODEL_URL=/models/krishimitra_crop_disease.onnx`
  - `VITE_LABELS_URL=/models/class_labels.json`
  - `VITE_CONFIDENCE_THRESHOLD=0.65`
- Ensure `vercel.json` or SPA rewrite rule redirects all routes to `/index.html` while keeping `/sw.js`, `/models/*`, and `/ort/*` static.
