# Backend API tests for Mane-Kelsa worker directory
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://hyper-local-naka.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def worker_payload():
    return {
        "name": "TEST_Ravi",
        "phone": "9999911111",
        "skills": ["cleaning", "gardening"],
        "daily_rate": 500,
        "area": "TEST_Vidyanagar",
        "latitude": 12.9716,
        "longitude": 77.5946,
    }


# Health/root
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("message") == "Mane-Kelsa API"


# Worker CRUD
class TestWorkerCRUD:
    def test_create_worker(self, session, worker_payload):
        r = session.post(f"{API}/workers", json=worker_payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "_id" not in data
        assert data["name"] == worker_payload["name"]
        assert data["phone"] == worker_payload["phone"]
        assert data["skills"] == worker_payload["skills"]
        assert data["daily_rate"] == 500
        assert data["is_available"] is False
        assert data["thumbs_up_count"] == 0
        assert "id" in data and len(data["id"]) > 0
        pytest.worker_id = data["id"]

    def test_create_worker_with_photo_optional(self, session, worker_payload):
        # Photo is optional
        payload = {**worker_payload, "name": "TEST_NoPhoto", "phone": "9999922222"}
        r = session.post(f"{API}/workers", json=payload)
        assert r.status_code == 200
        assert r.json().get("photo_base64") is None

    def test_get_worker(self, session):
        r = session.get(f"{API}/workers/{pytest.worker_id}")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "_id" not in data
        assert data["id"] == pytest.worker_id
        assert data["name"] == "TEST_Ravi"

    def test_get_worker_404(self, session):
        r = session.get(f"{API}/workers/non-existent-id-xyz")
        assert r.status_code == 404

    def test_list_workers(self, session):
        r = session.get(f"{API}/workers")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        # No _id in any item
        for w in data:
            assert "_id" not in w
        # Our test worker is present
        assert any(w["id"] == pytest.worker_id for w in data)


# Availability toggle
class TestAvailability:
    def test_toggle_on(self, session):
        r = session.put(
            f"{API}/workers/{pytest.worker_id}/availability",
            json={"is_available": True},
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["is_available"] is True
        assert "_id" not in data

    def test_toggle_persisted(self, session):
        r = session.get(f"{API}/workers/{pytest.worker_id}")
        assert r.status_code == 200
        assert r.json()["is_available"] is True

    def test_toggle_off(self, session):
        r = session.put(
            f"{API}/workers/{pytest.worker_id}/availability",
            json={"is_available": False},
        )
        assert r.status_code == 200
        assert r.json()["is_available"] is False
        # Re-enable for nearby filter test
        session.put(
            f"{API}/workers/{pytest.worker_id}/availability",
            json={"is_available": True},
        )

    def test_toggle_404(self, session):
        r = session.put(
            f"{API}/workers/nonexistent/availability",
            json={"is_available": True},
        )
        assert r.status_code == 404


# Nearby
class TestNearby:
    def test_nearby_available_only(self, session):
        r = session.get(
            f"{API}/workers/nearby",
            params={"lat": 12.97, "lon": 77.59, "available_only": "true"},
        )
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        for w in data:
            assert "_id" not in w
            assert w["is_available"] is True
        # Our worker (just toggled on) should appear
        assert any(w["id"] == pytest.worker_id for w in data)

    def test_nearby_all(self, session):
        r = session.get(
            f"{API}/workers/nearby",
            params={"lat": 12.97, "lon": 77.59, "available_only": "false"},
        )
        assert r.status_code == 200
        data = r.json()
        # Should include both available and not available
        assert any(w["id"] == pytest.worker_id for w in data)


# Rating
class TestRating:
    def test_rating_increment(self, session):
        # Get current count
        before = session.get(f"{API}/workers/{pytest.worker_id}").json()["thumbs_up_count"]
        r = session.post(
            f"{API}/workers/{pytest.worker_id}/rating",
            json={"worker_id": pytest.worker_id, "employer_phone": "8888800000"},
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["success"] is True
        assert data["thumbs_up_count"] == before + 1

        # Verify persistence via GET
        after = session.get(f"{API}/workers/{pytest.worker_id}").json()["thumbs_up_count"]
        assert after == before + 1
