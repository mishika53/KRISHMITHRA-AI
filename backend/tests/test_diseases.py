"""Disease and crop knowledge base API tests."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_list_crops_and_diseases(client: TestClient):
    crops_res = client.get("/api/crops")
    assert crops_res.status_code == 200
    crops = crops_res.json()
    slugs = {c["slug"] for c in crops}
    assert slugs == {"wheat", "rice", "cotton", "mustard"}

    diseases_res = client.get("/api/diseases")
    assert diseases_res.status_code == 200
    diseases = diseases_res.json()
    assert len(diseases) == 16

    wheat_res = client.get("/api/diseases", params={"crop_slug": "wheat"})
    assert wheat_res.status_code == 200
    wheat_diseases = wheat_res.json()
    assert len(wheat_diseases) == 4
    assert all(d["crop_slug"] == "wheat" for d in wheat_diseases)

    search_res = client.get("/api/diseases", params={"search": "Yellow Rust"})
    assert search_res.status_code == 200
    assert any(d["slug"] == "wheat-yellow-rust" for d in search_res.json())


def test_get_disease_detail_multilingual_and_not_found(client: TestClient):
    all_d = client.get("/api/diseases").json()
    yellow_rust = next(d for d in all_d if d["slug"] == "wheat-yellow-rust")

    detail_pa = client.get(f"/api/diseases/{yellow_rust['id']}", params={"language": "pa"})
    assert detail_pa.status_code == 200
    body = detail_pa.json()
    assert "ਪੀਲੀ ਕੁੰਗੀ" in body["name_pa"]
    assert "ਬਿਮਾਰੀ ਦੀ ਪਛਾਣ" in body["localized_explanation"]
    assert len(body["treatments"]) >= 3

    missing = client.get("/api/diseases/999999")
    assert missing.status_code == 404
