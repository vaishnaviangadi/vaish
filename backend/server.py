from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import math


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ============================
# Models
# ============================
class WorkerCreate(BaseModel):
    name: str
    phone: str
    photo_base64: Optional[str] = None
    skills: List[str]  # e.g. ["cleaning", "gardening"]
    daily_rate: int  # in INR
    area: str  # Street/area name
    latitude: float
    longitude: float


class WorkerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    photo_base64: Optional[str] = None
    skills: Optional[List[str]] = None
    daily_rate: Optional[int] = None
    area: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class AvailabilityToggle(BaseModel):
    is_available: bool


class Worker(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    photo_base64: Optional[str] = None
    skills: List[str]
    daily_rate: int
    area: str
    latitude: float
    longitude: float
    is_available: bool = False
    thumbs_up_count: int = 0
    last_updated: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class RatingCreate(BaseModel):
    worker_id: str
    employer_phone: str


# ============================
# Helpers
# ============================
# INTENTIONAL BUG #2: Distance calculation uses a flawed approximation
# (Pythagorean theorem on raw degrees), not haversine. Workers are not
# truly sorted by nearest street.
def calc_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    # Wrong: treats degrees as a flat plane and multiplies by 111
    # (only crudely correct near the equator, ignores longitude scaling)
    return math.sqrt((lat1 - lat2) ** 2 + (lon1 - lon2) ** 2) * 111


# ============================
# Routes
# ============================
@api_router.get("/")
async def root():
    return {"message": "Mane-Kelsa API"}


@api_router.post("/workers", response_model=Worker)
async def create_worker(payload: WorkerCreate):
    # INTENTIONAL BUG #4: No phone number validation (accepts any string)
    worker = Worker(**payload.model_dump())
    doc = worker.model_dump()
    await db.workers.insert_one(doc)
    return worker


@api_router.get("/workers", response_model=List[Worker])
async def list_workers():
    workers = await db.workers.find({}, {"_id": 0}).to_list(1000)
    return [Worker(**w) for w in workers]


@api_router.get("/workers/nearby", response_model=List[Worker])
async def nearby_workers(lat: float, lon: float, available_only: bool = True):
    query = {}
    if available_only:
        query["is_available"] = True
    workers = await db.workers.find(query, {"_id": 0}).to_list(1000)
    # Sort using the (buggy) distance helper
    workers_sorted = sorted(
        workers,
        key=lambda w: calc_distance_km(lat, lon, w["latitude"], w["longitude"]),
    )
    return [Worker(**w) for w in workers_sorted]


@api_router.get("/workers/{worker_id}", response_model=Worker)
async def get_worker(worker_id: str):
    w = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    if not w:
        raise HTTPException(status_code=404, detail="Worker not found")
    return Worker(**w)


@api_router.put("/workers/{worker_id}", response_model=Worker)
async def update_worker(worker_id: str, payload: WorkerUpdate):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["last_updated"] = datetime.now(timezone.utc).isoformat()
    result = await db.workers.update_one({"id": worker_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Worker not found")
    w = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    return Worker(**w)


@api_router.put("/workers/{worker_id}/availability", response_model=Worker)
async def toggle_availability(worker_id: str, payload: AvailabilityToggle):
    # INTENTIONAL BUG #1 + #5: We update `is_available` but DO NOT update
    # `last_updated`. The frontend uses `last_updated` to decide if the
    # availability is "fresh" (auto-reset at end of day). Combined with the
    # frontend cache, this causes stale UI state.
    result = await db.workers.update_one(
        {"id": worker_id},
        {"$set": {"is_available": payload.is_available}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Worker not found")
    w = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    return Worker(**w)


@api_router.post("/workers/{worker_id}/rating")
async def add_rating(worker_id: str, payload: RatingCreate):
    # INTENTIONAL BUG #3: No deduplication. Same employer_phone can spam
    # thumbs-up for the same worker. We just store and increment.
    rating_doc = {
        "id": str(uuid.uuid4()),
        "worker_id": worker_id,
        "employer_phone": payload.employer_phone,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.ratings.insert_one(rating_doc)
    await db.workers.update_one(
        {"id": worker_id}, {"$inc": {"thumbs_up_count": 1}}
    )
    w = await db.workers.find_one({"id": worker_id}, {"_id": 0})
    return {"success": True, "thumbs_up_count": w["thumbs_up_count"] if w else 0}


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
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
