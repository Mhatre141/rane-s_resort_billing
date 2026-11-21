import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    """Verify /health endpoint returns 200 OK and expected structure."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app"] == "Rane's Resort Billing System"
    assert "environment" in data
    assert "version" in data
    assert "database" in data
    assert "timestamp" in data


def test_api_v1_health_endpoint():
    """Verify /api/v1/health endpoint works identically."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_root_endpoint():
    """Verify root / endpoint returns service information."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "Rane's Resort Billing System"
    assert data["status"] == "online"
    assert data["health_check"] == "/health"

