import pytest
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    decode_access_token,
)


def test_password_hashing():
    """Verify password hashing produces distinct non-reversible hashes that verify correctly."""
    password = "SuperSecretPassword123"
    hashed = get_password_hash(password)

    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword456", hashed) is False


def test_jwt_creation_and_decoding():
    """Verify JWT access tokens encode subject and decode correctly."""
    user_id = 42
    token = create_access_token(subject=user_id)
    assert isinstance(token, str)

    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == str(user_id)
    assert payload["type"] == "access"
    assert "exp" in payload


def test_login_success_with_username(client, test_admin):
    """Verify login succeeds with valid username and password."""
    response = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": test_admin.username, "password": "securepass123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["expires_in_minutes"] > 0


def test_login_success_with_email(client, test_admin):
    """Verify login succeeds with email and password."""
    response = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": test_admin.email, "password": "securepass123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data


def test_login_invalid_password(client, test_admin):
    """Verify login fails with incorrect password and returns safe generic error."""
    response = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": test_admin.username, "password": "WrongPassword999"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect username/email or password"


def test_login_nonexistent_user(client):
    """Verify login fails for unknown user without disclosing whether username exists."""
    response = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "nonexistent_admin", "password": "securepass123"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect username/email or password"


def test_current_admin_me_endpoint_authorized(client, test_admin, auth_headers):
    """Verify /api/v1/auth/me returns the authenticated admin's details."""
    response = client.get("/api/v1/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == test_admin.id
    assert data["username"] == test_admin.username
    assert data["email"] == test_admin.email
    assert data["is_active"] is True


def test_current_admin_me_endpoint_unauthorized(client):
    """Verify /api/v1/auth/me rejects requests without an authentication token."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_current_admin_me_endpoint_invalid_token(client):
    """Verify /api/v1/auth/me rejects forged or corrupted tokens."""
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid.forged.token"},
    )
    assert response.status_code == 401


def test_logout_endpoint(client, auth_headers):
    """Verify /api/v1/auth/logout succeeds for authenticated admin."""
    response = client.post("/api/v1/auth/logout", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["success"] is True

