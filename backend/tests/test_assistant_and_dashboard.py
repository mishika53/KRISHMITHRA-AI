"""AI Farming Assistant and Farmer Dashboard API tests."""

from __future__ import annotations

from fastapi.testclient import TestClient


def _auth_headers(client: TestClient) -> dict:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Sukhwinder Kaur",
            "phone": "9888877776",
            "password": "password123",
            "preferred_language": "pa",
        },
    )
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_multilingual_assistant_chat(client: TestClient):
    headers = _auth_headers(client)

    res_pa = client.post(
        "/api/assistant/chat",
        headers=headers,
        json={
            "message": "ਮੇਰੀ ਕਣਕ ਦੇ ਪੱਤੇ ਪੀਲੇ ਹੋ ਰਹੇ ਹਨ, ਪੀਲੀ ਕੁੰਗੀ ਬਾਰੇ ਦੱਸੋ",
            "language": "pa",
        },
    )
    assert res_pa.status_code == 200
    data_pa = res_pa.json()
    assert data_pa["language"] == "pa"
    assert "wheat-yellow-rust" in data_pa["referenced_diseases"]
    assert "ਪੀਲੀ ਕੁੰਗੀ" in data_pa["reply"]
    assert len(data_pa["messages"]) == 2

    res_hi = client.post(
        "/api/assistant/chat",
        headers=headers,
        json={
            "message": "धान में झुलसा रोग से बचाव कैसे करें?",
            "language": "hi",
            "session_id": data_pa["session_id"],
        },
    )
    assert res_hi.status_code == 200
    assert len(res_hi.json()["messages"]) == 4


def test_dashboard_stats_aggregation(client: TestClient):
    headers = _auth_headers(client)

    client.post(
        "/api/detection/sync",
        headers=headers,
        json={
            "crop_slug": "wheat",
            "predicted_label": "wheat_yellow_rust",
            "confidence_score": 0.89,
            "is_confident": True,
            "is_healthy": False,
            "language": "en",
            "top_predictions": [],
        },
    )
    client.post(
        "/api/detection/sync",
        headers=headers,
        json={
            "crop_slug": "rice",
            "predicted_label": "rice_healthy",
            "confidence_score": 0.92,
            "is_confident": True,
            "is_healthy": True,
            "language": "en",
            "top_predictions": [],
        },
    )

    stats_res = client.get("/api/dashboard/stats", headers=headers)
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_diagnoses"] == 2
    assert stats["healthy_count"] == 1
    assert stats["diseased_count"] == 1
    assert stats["uncertain_count"] == 0
    assert len(stats["frequent_diseases"]) == 1
    assert stats["frequent_diseases"][0]["disease_slug"] == "wheat-yellow-rust"
