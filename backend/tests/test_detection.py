"""Image upload validation, ONNX inference, low-confidence gating, and history tests."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.services.inference_service import set_predictor_for_testing
from ml.inference.predictor import CropDiseasePredictor, InferenceResult, PredictionCandidate
from tests.conftest import make_test_image_bytes


def _auth_headers(client: TestClient) -> dict:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Baljit Singh",
            "phone": "9812345678",
            "password": "password123",
            "preferred_language": "en",
        },
    )
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_image_upload_validation(client: TestClient):
    headers = _auth_headers(client)

    # Unsupported MIME
    bad_mime = client.post(
        "/api/detection/predict",
        headers=headers,
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert bad_mime.status_code == 400

    # Empty image
    empty = client.post(
        "/api/detection/predict",
        headers=headers,
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert empty.status_code == 400

    # Corrupted image bytes
    corrupt = client.post(
        "/api/detection/predict",
        headers=headers,
        files={"file": ("corrupt.jpg", b"not-a-valid-jpeg-payload", "image/jpeg")},
    )
    assert corrupt.status_code == 400

    # Too small dimensions (< 32x32)
    tiny_bytes = make_test_image_bytes(width=16, height=16)
    tiny = client.post(
        "/api/detection/predict",
        headers=headers,
        files={"file": ("tiny.jpg", tiny_bytes, "image/jpeg")},
    )
    assert tiny.status_code == 400

    # Exceeds max size
    oversized = b"\xff\xd8\xff" + (b"0" * (6 * 1024 * 1024))
    big = client.post(
        "/api/detection/predict",
        headers=headers,
        files={"file": ("big.jpg", oversized, "image/jpeg")},
    )
    assert big.status_code == 413


def test_real_onnx_inference_and_low_confidence_guard(client: TestClient):
    headers = _auth_headers(client)
    settings = get_settings()
    model_path = Path(settings.ML_MODEL_PATH)
    labels_path = Path(settings.ML_LABELS_PATH)

    assert model_path.exists(), f"Expected ONNX model at {model_path}"
    predictor = CropDiseasePredictor(
        model_path=model_path,
        labels_path=labels_path,
        confidence_threshold=0.65,
    )
    set_predictor_for_testing(predictor)

    img_bytes = make_test_image_bytes(width=256, height=256, color=(40, 120, 50))
    res = client.post(
        "/api/detection/predict",
        headers=headers,
        data={"crop_slug": "wheat", "language": "en"},
        files={"file": ("leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert res.status_code == 201
    body = res.json()
    assert len(body["top_predictions"]) == 3
    assert body["confidence_score"] > 0

    # For an un-finetuned backbone or uncertain leaf image, threshold 0.65 triggers low-confidence guard
    if not body["is_confident"]:
        assert body["predicted_label"] is None
        assert (
            "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert."
            in body["low_confidence_message"]
        )


def test_confident_prediction_history_detail_and_offline_sync(client: TestClient):
    headers = _auth_headers(client)

    class DeterministicPredictor:
        def predict(self, image_bytes: bytes, crop_filter=None, top_k: int = 3) -> InferenceResult:
            top = PredictionCandidate(
                label="wheat_yellow_rust",
                crop="wheat",
                disease_slug="wheat-yellow-rust",
                display_name="Wheat — Yellow Rust (Stripe Rust)",
                confidence=0.912,
                is_healthy=False,
            )
            return InferenceResult(
                is_confident=True,
                top_prediction=top,
                top_k=[top],
                confidence_threshold=0.65,
                message="Confident prediction generated.",
                weights_status="fine_tuned",
            )

    set_predictor_for_testing(DeterministicPredictor())  # type: ignore[arg-type]

    img_bytes = make_test_image_bytes(width=224, height=224)
    res = client.post(
        "/api/detection/predict",
        headers=headers,
        data={"crop_slug": "wheat", "language": "pa"},
        files={"file": ("wheat_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert res.status_code == 201
    diag = res.json()
    assert diag["is_confident"] is True
    assert diag["predicted_label"] == "wheat_yellow_rust"
    assert diag["disease"]["slug"] == "wheat-yellow-rust"
    assert "ਪੀਲੀ ਕੁੰਗੀ" in diag["disease"]["name_pa"]

    # Sync offline report
    sync_res = client.post(
        "/api/detection/sync",
        headers=headers,
        json={
            "crop_slug": "wheat",
            "predicted_label": "wheat_healthy",
            "confidence_score": 0.88,
            "is_confident": True,
            "is_healthy": True,
            "language": "en",
            "top_predictions": [],
            "image_reference": "offline-local-capture",
        },
    )
    assert sync_res.status_code == 201
    assert sync_res.json()["inference_mode"] == "offline_synced"

    # History & Detail
    hist_res = client.get("/api/detection/history", headers=headers)
    assert hist_res.status_code == 200
    assert hist_res.json()["total"] == 2

    detail_res = client.get(f"/api/detection/{diag['id']}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == diag["id"]
