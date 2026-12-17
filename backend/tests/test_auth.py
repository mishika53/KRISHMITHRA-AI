"""Authentication, JWT, and farmer profile tests."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_register_login_and_profile(client: TestClient):
    reg_payload = {
        "full_name": "Harpreet Singh",
        "phone": "9876543210",
        "password": "securepassword123",
        "district": "Ludhiana",
        "village": "Jagraon",
        "preferred_language": "pa",
    }
    res = client.post("/api/auth/register", json=reg_payload)
    assert res.status_code == 201
    data = res.json()
    assert data["access_token"]
    assert data["user"]["full_name"] == "Harpreet Singh"
    assert data["user"]["preferred_language"] == "pa"

    # Duplicate phone fails with 409
    dup = client.post("/api/auth/register", json=reg_payload)
    assert dup.status_code == 409

    # Login with phone
    login_res = client.post(
        "/api/auth/login",
        json={"identifier": "9876543210", "password": "securepassword123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Protected /auth/me requires valid token
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    bad_auth = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert bad_auth.status_code == 401

    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["district"] == "Ludhiana"

    # Profile update
    upd_res = client.put(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
        json={"preferred_language": "hi", "district": "Bathinda"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["preferred_language"] == "hi"
    assert upd_res.json()["district"] == "Bathinda"


def test_register_requires_phone_or_email(client: TestClient):
    res = client.post(
        "/api/auth/register",
        json={"full_name": "Test Farmer", "password": "password123", "preferred_language": "en"},
    )
    assert res.status_code == 422


def test_login_wrong_password(client: TestClient):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Gurdeep Kaur",
            "email": "gurdeep@example.com",
            "password": "correctpassword",
            "preferred_language": "en",
        },
    )
    bad = client.post(
        "/api/auth/login",
        json={"identifier": "gurdeep@example.com", "password": "wrongpassword"},
    )
    assert bad.status_code == 401
