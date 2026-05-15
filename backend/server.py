from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Set
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ------------------------- Models -------------------------

SKILLS = ["cleaning", "gardening", "cooking", "driving", "childcare"]


class LoginRequest(BaseModel):
    phone: str
    name: str
    role: str  # "worker" | "employer"


class UserOut(BaseModel):
    id: str
    phone: str
    name: str
    role: str


class WorkerProfile(BaseModel):
    id: str
    user_id: str
    name: str
    phone: str
    skill: str
    daily_rate: int
    area: str
    photo: str  # url or base64
    available: bool = False
    thumbs_up: int = 0
    rated_by: List[str] = []
    created_at: str
    updated_at: str


class WorkerCreate(BaseModel):
    user_id: str
    name: str
    phone: str
    skill: str
    daily_rate: int
    area: str
    photo: str
    available: bool = False


class WorkerUpdate(BaseModel):
    name: Optional[str] = None
    skill: Optional[str] = None
    daily_rate: Optional[int] = None
    area: Optional[str] = None
    photo: Optional[str] = None


class AvailabilityUpdate(BaseModel):
    available: bool


class ThumbsUpRequest(BaseModel):
    employer_id: str


# ------------------------- WebSocket Manager -------------------------


class ConnectionManager:
    def __init__(self) -> None:
        self.connections: Set[WebSocket] = set()

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self.connections.add(ws)

    def disconnect(self, ws: WebSocket) -> None:
        self.connections.discard(ws)

    async def broadcast(self, message: dict) -> None:
        dead = []
        for ws in self.connections:
            try:
                await ws.send_text(json.dumps(message))
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.connections.discard(ws)


manager = ConnectionManager()


# ------------------------- Helpers -------------------------


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def clean_worker(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    return doc


# ------------------------- Routes -------------------------


@api_router.get("/")
async def root():
    return {"message": "Mane-Kelsa API", "ok": True}


@api_router.post("/auth/login", response_model=UserOut)
async def login(req: LoginRequest):
    if req.role not in ("worker", "employer"):
        raise HTTPException(status_code=400, detail="invalid role")
    phone = req.phone.strip()
    if not phone or not req.name.strip():
        raise HTTPException(status_code=400, detail="phone and name required")

    existing = await db.users.find_one({"phone": phone, "role": req.role}, {"_id": 0})
    if existing:
        # Update name in case it changed
        await db.users.update_one(
            {"id": existing["id"]}, {"$set": {"name": req.name.strip()}}
        )
        existing["name"] = req.name.strip()
        return UserOut(**existing)

    user = {
        "id": str(uuid.uuid4()),
        "phone": phone,
        "name": req.name.strip(),
        "role": req.role,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user.copy())
    return UserOut(id=user["id"], phone=user["phone"], name=user["name"], role=user["role"])


@api_router.get("/workers", response_model=List[WorkerProfile])
async def list_workers(
    skill: Optional[str] = None,
    area: Optional[str] = None,
    available_only: bool = False,
):
    query: dict = {}
    if skill and skill != "all":
        query["skill"] = skill
    if available_only:
        query["available"] = True

    cursor = db.workers.find(query, {"_id": 0})
    workers = await cursor.to_list(1000)

    if area:
        area_l = area.strip().lower()

        def score(w: dict) -> int:
            a = (w.get("area") or "").lower()
            if a == area_l:
                return 0
            if area_l in a or a in area_l:
                return 1
            return 2

        workers.sort(key=lambda w: (score(w), w.get("name", "")))
    else:
        workers.sort(key=lambda w: (w.get("area") or "", w.get("name", "")))

    return [WorkerProfile(**w) for w in workers]


@api_router.get("/workers/by-user/{user_id}", response_model=Optional[WorkerProfile])
async def get_worker_by_user(user_id: str):
    doc = await db.workers.find_one({"user_id": user_id}, {"_id": 0})
    if not doc:
        return None
    return WorkerProfile(**doc)


@api_router.get("/workers/{worker_id}", response_model=WorkerProfile)
async def get_worker(worker_id: str):
    doc = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="worker not found")
    return WorkerProfile(**doc)


@api_router.post("/workers", response_model=WorkerProfile)
async def upsert_worker(req: WorkerCreate):
    if req.skill not in SKILLS:
        raise HTTPException(status_code=400, detail="invalid skill")

    existing = await db.workers.find_one({"user_id": req.user_id}, {"_id": 0})
    ts = now_iso()
    if existing:
        update = {
            "name": req.name,
            "phone": req.phone,
            "skill": req.skill,
            "daily_rate": req.daily_rate,
            "area": req.area,
            "photo": req.photo,
            "available": req.available,
            "updated_at": ts,
        }
        await db.workers.update_one({"id": existing["id"]}, {"$set": update})
        existing.update(update)
        return WorkerProfile(**existing)

    worker = {
        "id": str(uuid.uuid4()),
        "user_id": req.user_id,
        "name": req.name,
        "phone": req.phone,
        "skill": req.skill,
        "daily_rate": req.daily_rate,
        "area": req.area,
        "photo": req.photo,
        "available": req.available,
        "thumbs_up": 0,
        "rated_by": [],
        "created_at": ts,
        "updated_at": ts,
    }
    await db.workers.insert_one(worker.copy())
    return WorkerProfile(**worker)


@api_router.put("/workers/{worker_id}/availability", response_model=WorkerProfile)
async def set_availability(worker_id: str, req: AvailabilityUpdate):
    doc = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="worker not found")
    await db.workers.update_one(
        {"id": worker_id},
        {"$set": {"available": req.available, "updated_at": now_iso()}},
    )
    doc["available"] = req.available
    doc["updated_at"] = now_iso()
    await manager.broadcast(
        {
            "type": "availability_update",
            "worker_id": worker_id,
            "available": req.available,
        }
    )
    return WorkerProfile(**doc)


@api_router.post("/workers/{worker_id}/thumbs-up", response_model=WorkerProfile)
async def thumbs_up(worker_id: str, req: ThumbsUpRequest):
    doc = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="worker not found")
    if req.employer_id in doc.get("rated_by", []):
        raise HTTPException(status_code=400, detail="already rated")

    await db.workers.update_one(
        {"id": worker_id},
        {
            "$inc": {"thumbs_up": 1},
            "$push": {"rated_by": req.employer_id},
            "$set": {"updated_at": now_iso()},
        },
    )
    updated = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    await manager.broadcast(
        {
            "type": "rating_update",
            "worker_id": worker_id,
            "thumbs_up": updated["thumbs_up"],
        }
    )
    return WorkerProfile(**updated)


@api_router.post("/seed")
async def seed():
    # Idempotent reseed
    await db.workers.delete_many({"seed": True})

    samples = [
        {
            "name": "ಲಕ್ಷ್ಮಿ ಬಾಯಿ",
            "phone": "+919900112233",
            "skill": "cleaning",
            "daily_rate": 400,
            "area": "Gandhi Bazaar",
            "photo": "https://images.unsplash.com/photo-1614025000673-edf238aaf5d4?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
            "available": True,
        },
        {
            "name": "ರಮೇಶ್ ಕುಮಾರ್",
            "phone": "+919900223344",
            "skill": "gardening",
            "daily_rate": 500,
            "area": "Jayanagar",
            "photo": "https://images.unsplash.com/photo-1651001525995-b7171e96eef8?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
            "available": True,
        },
        {
            "name": "ಸುರೇಶ್ ನಾಯಕ್",
            "phone": "+919900334455",
            "skill": "driving",
            "daily_rate": 700,
            "area": "Basavanagudi",
            "photo": "https://images.pexels.com/photos/14796899/pexels-photo-14796899.jpeg?auto=compress&cs=tinysrgb&w=400",
            "available": False,
        },
        {
            "name": "ಗೀತಾ ದೇವಿ",
            "phone": "+919900445566",
            "skill": "cooking",
            "daily_rate": 600,
            "area": "Malleshwaram",
            "photo": "https://images.unsplash.com/photo-1635341540339-383762dc889e?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
            "available": True,
        },
        {
            "name": "ಪಾರ್ವತಿ",
            "phone": "+919900556677",
            "skill": "childcare",
            "daily_rate": 550,
            "area": "Jayanagar",
            "photo": "https://images.unsplash.com/photo-1635341540339-383762dc889e?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
            "available": False,
        },
        {
            "name": "ಮಂಜುನಾಥ",
            "phone": "+919900667788",
            "skill": "gardening",
            "daily_rate": 450,
            "area": "Gandhi Bazaar",
            "photo": "https://images.unsplash.com/photo-1651001525995-b7171e96eef8?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
            "available": True,
        },
    ]

    ts = now_iso()
    docs = []
    for s in samples:
        docs.append(
            {
                "id": str(uuid.uuid4()),
                "user_id": "seed-" + str(uuid.uuid4()),
                "thumbs_up": 0,
                "rated_by": [],
                "created_at": ts,
                "updated_at": ts,
                "seed": True,
                **s,
            }
        )
    if docs:
        await db.workers.insert_many([d.copy() for d in docs])
    return {"inserted": len(docs)}


# WebSocket route (no /api prefix is fine for kubernetes if mounted at /api/ws)
@app.websocket("/api/ws")
async def websocket_endpoint(ws: WebSocket):
    await manager.connect(ws)
    try:
        while True:
            # Keep alive; ignore incoming messages
            await ws.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(ws)
    except Exception:
        manager.disconnect(ws)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup_seed():
    # Auto-seed if empty
    count = await db.workers.count_documents({})
    if count == 0:
        logger.info("No workers found, seeding sample data...")
        await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
