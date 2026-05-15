"""Backend tests for Mane-Kelsa hyperlocal work directory API."""
import os
import json
import uuid
import pytest
import requests
import websocket  # websocket-client
import threading
import time

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "http://localhost:8001").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Health ----------
class TestHealth:
    def test_health(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert data.get("ok") is True


# ---------- Auth ----------
class TestAuth:
    def test_worker_login_creates_and_is_idempotent(self, session):
        phone = f"+9199{uuid.uuid4().int % 10**8:08d}"
        payload = {"phone": phone, "name": "TEST Worker A", "role": "worker"}
        r1 = session.post(f"{API}/auth/login", json=payload)
        assert r1.status_code == 200, r1.text
        u1 = r1.json()
        assert u1["phone"] == phone
        assert u1["role"] == "worker"
        assert "_id" not in u1
        # Second login returns same id
        r2 = session.post(f"{API}/auth/login", json=payload)
        assert r2.status_code == 200
        u2 = r2.json()
        assert u2["id"] == u1["id"]

    def test_same_phone_different_role(self, session):
        phone = f"+9199{uuid.uuid4().int % 10**8:08d}"
        r1 = session.post(f"{API}/auth/login", json={"phone": phone, "name": "TEST Dual", "role": "worker"})
        r2 = session.post(f"{API}/auth/login", json={"phone": phone, "name": "TEST Dual", "role": "employer"})
        assert r1.status_code == 200 and r2.status_code == 200
        assert r1.json()["id"] != r2.json()["id"]
        assert r2.json()["role"] == "employer"

    def test_invalid_role(self, session):
        r = session.post(f"{API}/auth/login", json={"phone": "+919900000000", "name": "X", "role": "admin"})
        assert r.status_code == 400


# ---------- Workers list / filters ----------
class TestWorkersList:
    def test_seeded_workers_present(self, session):
        r = session.get(f"{API}/workers")
        assert r.status_code == 200
        workers = r.json()
        assert isinstance(workers, list)
        # At least 6 workers with Kannada names (seeded sample data)
        kannada = [w for w in workers if any(ord(c) > 127 for c in w["name"])]
        assert len(kannada) >= 6, f"expected >=6 kannada-named workers, got {len(kannada)}"
        # No _id leakage
        for w in workers:
            assert "_id" not in w

    def test_filter_by_skill_gardening(self, session):
        r = session.get(f"{API}/workers", params={"skill": "gardening"})
        assert r.status_code == 200
        workers = r.json()
        assert len(workers) >= 2
        assert all(w["skill"] == "gardening" for w in workers)

    def test_filter_available_only(self, session):
        r = session.get(f"{API}/workers", params={"available_only": "true"})
        assert r.status_code == 200
        workers = r.json()
        assert len(workers) >= 1
        assert all(w["available"] is True for w in workers)

    def test_sort_by_area_jayanagar(self, session):
        r = session.get(f"{API}/workers", params={"area": "Jayanagar"})
        assert r.status_code == 200
        workers = r.json()
        assert len(workers) >= 1
        # First worker should be in Jayanagar
        assert workers[0]["area"].lower() == "jayanagar"


# ---------- Worker upsert / by-user ----------
class TestWorkerUpsert:
    @pytest.fixture(scope="class")
    def worker_user(self, session):
        phone = f"+9199{uuid.uuid4().int % 10**8:08d}"
        r = session.post(f"{API}/auth/login", json={"phone": phone, "name": "TEST Upsert", "role": "worker"})
        return r.json()

    def test_by_user_returns_null_when_missing(self, session, worker_user):
        r = session.get(f"{API}/workers/by-user/{worker_user['id']}")
        assert r.status_code == 200
        assert r.json() is None

    def test_create_worker(self, session, worker_user):
        payload = {
            "user_id": worker_user["id"],
            "name": worker_user["name"],
            "phone": worker_user["phone"],
            "skill": "cleaning",
            "daily_rate": 350,
            "area": "TEST_Area",
            "photo": "https://example.com/p.jpg",
            "available": True,
        }
        r = session.post(f"{API}/workers", json=payload)
        assert r.status_code == 200, r.text
        w = r.json()
        assert w["skill"] == "cleaning"
        assert w["daily_rate"] == 350
        assert "_id" not in w
        # Verify by-user
        r2 = session.get(f"{API}/workers/by-user/{worker_user['id']}")
        assert r2.status_code == 200
        assert r2.json()["id"] == w["id"]

    def test_update_existing_worker(self, session, worker_user):
        payload = {
            "user_id": worker_user["id"],
            "name": worker_user["name"],
            "phone": worker_user["phone"],
            "skill": "cooking",
            "daily_rate": 600,
            "area": "TEST_Area2",
            "photo": "https://example.com/p2.jpg",
            "available": False,
        }
        r = session.post(f"{API}/workers", json=payload)
        assert r.status_code == 200
        w = r.json()
        assert w["skill"] == "cooking"
        assert w["daily_rate"] == 600
        # GET to confirm persistence
        r2 = session.get(f"{API}/workers/by-user/{worker_user['id']}")
        assert r2.json()["skill"] == "cooking"

    def test_invalid_skill_rejected(self, session, worker_user):
        payload = {
            "user_id": worker_user["id"],
            "name": "x", "phone": "x", "skill": "hacking",
            "daily_rate": 1, "area": "x", "photo": "x",
        }
        r = session.post(f"{API}/workers", json=payload)
        assert r.status_code == 400


# ---------- Availability + WebSocket ----------
class TestAvailabilityAndWS:
    @pytest.fixture(scope="class")
    def seeded_worker(self, session):
        r = session.get(f"{API}/workers")
        assert r.status_code == 200
        return r.json()[0]

    def test_toggle_availability(self, session, seeded_worker):
        wid = seeded_worker["id"]
        current = seeded_worker["available"]
        r = session.put(f"{API}/workers/{wid}/availability", json={"available": not current})
        assert r.status_code == 200
        assert r.json()["available"] is (not current)
        # Toggle back
        r2 = session.put(f"{API}/workers/{wid}/availability", json={"available": current})
        assert r2.json()["available"] is current

    def test_availability_404(self, session):
        r = session.put(f"{API}/workers/nonexistent/availability", json={"available": True})
        assert r.status_code == 404

    def test_websocket_broadcasts_availability(self, session, seeded_worker):
        ws_url = BASE_URL.replace("https://", "wss://").replace("http://", "ws://") + "/api/ws"
        messages = []
        connected = threading.Event()

        def on_open(ws):
            connected.set()

        def on_message(ws, msg):
            try:
                messages.append(json.loads(msg))
            except Exception:
                pass

        ws = websocket.WebSocketApp(ws_url, on_open=on_open, on_message=on_message)
        t = threading.Thread(target=ws.run_forever, daemon=True)
        t.start()
        assert connected.wait(timeout=10), "WebSocket failed to connect"
        time.sleep(0.5)

        wid = seeded_worker["id"]
        # Trigger broadcast
        session.put(f"{API}/workers/{wid}/availability", json={"available": True})
        time.sleep(1.5)
        # Trigger another to be safe
        session.put(f"{API}/workers/{wid}/availability", json={"available": False})
        time.sleep(1.5)
        ws.close()

        types = [m.get("type") for m in messages]
        assert "availability_update" in types, f"got messages: {messages}"


# ---------- Thumbs up ----------
class TestThumbsUp:
    @pytest.fixture(scope="class")
    def fresh_worker(self, session):
        # Create a dedicated worker via upsert so we control rated_by state
        phone = f"+9199{uuid.uuid4().int % 10**8:08d}"
        u = session.post(f"{API}/auth/login", json={"phone": phone, "name": "TEST Rated", "role": "worker"}).json()
        payload = {
            "user_id": u["id"], "name": u["name"], "phone": u["phone"],
            "skill": "gardening", "daily_rate": 400, "area": "TEST_Rate_Area",
            "photo": "x", "available": True,
        }
        return session.post(f"{API}/workers", json=payload).json()

    def test_thumbs_up_increments(self, session, fresh_worker):
        emp_id = "emp-" + str(uuid.uuid4())
        before = fresh_worker["thumbs_up"]
        r = session.post(f"{API}/workers/{fresh_worker['id']}/thumbs-up", json={"employer_id": emp_id})
        assert r.status_code == 200
        assert r.json()["thumbs_up"] == before + 1

    def test_thumbs_up_duplicate_rejected(self, session, fresh_worker):
        emp_id = "emp-dup-" + str(uuid.uuid4())
        r1 = session.post(f"{API}/workers/{fresh_worker['id']}/thumbs-up", json={"employer_id": emp_id})
        assert r1.status_code == 200
        r2 = session.post(f"{API}/workers/{fresh_worker['id']}/thumbs-up", json={"employer_id": emp_id})
        assert r2.status_code == 400

    def test_thumbs_up_ws_broadcast(self, session, fresh_worker):
        ws_url = BASE_URL.replace("https://", "wss://").replace("http://", "ws://") + "/api/ws"
        messages = []
        connected = threading.Event()

        def on_open(ws):
            connected.set()

        def on_message(ws, msg):
            try:
                messages.append(json.loads(msg))
            except Exception:
                pass

        ws = websocket.WebSocketApp(ws_url, on_open=on_open, on_message=on_message)
        threading.Thread(target=ws.run_forever, daemon=True).start()
        assert connected.wait(timeout=10)
        time.sleep(0.5)
        emp_id = "emp-ws-" + str(uuid.uuid4())
        session.post(f"{API}/workers/{fresh_worker['id']}/thumbs-up", json={"employer_id": emp_id})
        time.sleep(1.5)
        ws.close()
        assert any(m.get("type") == "rating_update" for m in messages), f"messages: {messages}"


# ---------- No _id leakage global ----------
class TestNoIdLeak:
    def test_no_id_in_workers(self, session):
        r = session.get(f"{API}/workers")
        for w in r.json():
            assert "_id" not in w
