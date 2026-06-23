from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Header, Query, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import requests
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'changeme')
EVENT_PASSWORD = os.environ.get('EVENT_PASSWORD', 'amore2026')
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY')
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = "fanta-matrimonio"

storage_key = None

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============ Storage helpers ============
def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# ============ Models ============
class Player(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    score: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class LoginRequest(BaseModel):
    username: str
    event_password: str


class AdminLoginRequest(BaseModel):
    password: str


class Event(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = ""
    points: int  # positive = bonus, negative = malus
    type: Literal["bonus", "malus"] = "bonus"
    category: Optional[str] = "Generale"
    triggered: bool = False
    triggered_at: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    points: int
    type: Literal["bonus", "malus"] = "bonus"
    category: Optional[str] = "Generale"


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    points: Optional[int] = None
    type: Optional[Literal["bonus", "malus"]] = None
    category: Optional[str] = None


class PredictionRequest(BaseModel):
    username: str
    event_ids: List[str]


class Photo(BaseModel):
    id: str
    storage_path: str
    uploader: str
    caption: Optional[str] = ""
    content_type: str
    created_at: str


# ============ Seed default events ============
DEFAULT_EVENTS = [
    {"title": "Lo sposo si commuove all'altare", "description": "Francesco versa una lacrima quando entra Marika", "points": 15, "type": "bonus", "category": "Emozioni"},
    {"title": "La sposa si commuove durante le promesse", "description": "Marika piange leggendo le promesse", "points": 15, "type": "bonus", "category": "Emozioni"},
    {"title": "Madre della sposa in lacrime", "description": "La mamma di Marika non riesce a trattenersi", "points": 10, "type": "bonus", "category": "Emozioni"},
    {"title": "Padre della sposa con voce rotta", "description": "Il papà di Marika si emoziona accompagnando la figlia", "points": 10, "type": "bonus", "category": "Emozioni"},
    {"title": "Testimone fa discorso commovente", "description": "Almeno un testimone fa piangere la sala", "points": 10, "type": "bonus", "category": "Emozioni"},
    {"title": "Sposa in ritardo > 15 minuti", "description": "La sposa arriva in ritardo all'altare", "points": 5, "type": "bonus", "category": "Cerimonia"},
    {"title": "Anello che cade", "description": "Uno degli anelli sfugge durante lo scambio", "points": 20, "type": "bonus", "category": "Cerimonia"},
    {"title": "Riso/petali in faccia agli sposi", "description": "Lancio del riso un po' troppo aggressivo", "points": 5, "type": "bonus", "category": "Cerimonia"},
    {"title": "Lancio del bouquet riuscito", "description": "Il bouquet viene preso al volo", "points": 10, "type": "bonus", "category": "Ricevimento"},
    {"title": "Lancio della giarrettiera", "description": "Lo sposo esegue il classico lancio", "points": 10, "type": "bonus", "category": "Ricevimento"},
    {"title": "Taglio della torta nel naso", "description": "Gli sposi si sporcano a vicenda con la torta", "points": 15, "type": "bonus", "category": "Ricevimento"},
    {"title": "Brindisi degli sposi", "description": "Francesco e Marika brindano insieme al microfono", "points": 5, "type": "bonus", "category": "Ricevimento"},
    {"title": "Brindisi del testimone", "description": "Discorso di brindisi da parte di un testimone", "points": 8, "type": "bonus", "category": "Ricevimento"},
    {"title": "Sposi ballano lento", "description": "Il primo ballo degli sposi", "points": 5, "type": "bonus", "category": "Ricevimento"},
    {"title": "Trenino in pista", "description": "Si forma un trenino tra gli invitati", "points": 8, "type": "bonus", "category": "Ricevimento"},
    {"title": "Macarena o Yamaha", "description": "Parte un classico ballo di gruppo", "points": 5, "type": "bonus", "category": "Ricevimento"},
    {"title": "Lo sposo si toglie la giacca", "description": "Francesco si libera della giacca durante la festa", "points": 5, "type": "bonus", "category": "Outfit"},
    {"title": "Sposa cambia abito", "description": "Marika cambia in abito da festa", "points": 10, "type": "bonus", "category": "Outfit"},
    {"title": "Invitato con scarpe da ginnastica", "description": "Almeno un invitato a sorpresa con sneakers", "points": 5, "type": "bonus", "category": "Outfit"},
    {"title": "Tacco rotto durante la festa", "description": "Un'invitata rompe un tacco", "points": 10, "type": "bonus", "category": "Outfit"},
    {"title": "Invitato fuori dress code", "description": "Qualcuno vestito davvero male per l'occasione", "points": -5, "type": "malus", "category": "Outfit"},
    {"title": "Bambino piange in chiesa", "description": "Un bimbo rompe il silenzio della cerimonia", "points": 5, "type": "bonus", "category": "Cerimonia"},
    {"title": "Photobomb di un invitato", "description": "Qualcuno rovina una foto importante", "points": 8, "type": "bonus", "category": "Foto"},
    {"title": "Drone per le foto", "description": "C'è un drone per le riprese aeree", "points": 5, "type": "bonus", "category": "Foto"},
    {"title": "Sposo ubriaco a fine serata", "description": "Francesco visibilmente brillo dopo l'open bar", "points": -5, "type": "malus", "category": "Ricevimento"},
    {"title": "Tavolo che canta a squarciagola", "description": "Almeno un tavolo intera in coro", "points": 10, "type": "bonus", "category": "Ricevimento"},
    {"title": "Coro dei colleghi/amici", "description": "Gli amici dedicano una canzone agli sposi", "points": 10, "type": "bonus", "category": "Ricevimento"},
    {"title": "Sorpresa per gli sposi", "description": "Video, regalo o coreografia a sorpresa", "points": 15, "type": "bonus", "category": "Sorprese"},
    {"title": "Fuochi d'artificio", "description": "Spettacolo pirotecnico a fine serata", "points": 15, "type": "bonus", "category": "Sorprese"},
    {"title": "Confettata aperta dopo le 23", "description": "La confettata viene aperta tardi nella serata", "points": 5, "type": "bonus", "category": "Ricevimento"},
]


# ============ Routes ============
@api_router.get("/")
async def root():
    return {"message": "FantaMatrimonio API", "couple": "Francesco & Marika", "date": "2026-09-06"}


# Auth
@api_router.post("/auth/login")
async def login(req: LoginRequest):
    if req.event_password != EVENT_PASSWORD:
        raise HTTPException(status_code=401, detail="Password evento errata. Chiedi agli sposi!")
    username = req.username.strip()
    if not username or len(username) < 2:
        raise HTTPException(status_code=400, detail="Nome utente non valido (minimo 2 caratteri)")
    existing = await db.players.find_one({"username": username}, {"_id": 0})
    if existing:
        return {"player": existing, "is_new": False}
    player = Player(username=username)
    await db.players.insert_one(player.model_dump())
    return {"player": player.model_dump(), "is_new": True}


@api_router.post("/auth/admin")
async def admin_login(req: AdminLoginRequest):
    if req.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Password admin errata")
    return {"token": "admin", "ok": True}


# Events (public read)
@api_router.get("/events")
async def list_events():
    events = await db.events.find({}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    return events


# Admin events CRUD
@api_router.post("/admin/events")
async def create_event(req: EventCreate, x_admin_password: str = Header(None)):
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    event = Event(**req.model_dump())
    await db.events.insert_one(event.model_dump())
    return event.model_dump()


@api_router.put("/admin/events/{event_id}")
async def update_event(event_id: str, req: EventUpdate, x_admin_password: str = Header(None)):
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    updates = {k: v for k, v in req.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Nessuna modifica")
    result = await db.events.update_one({"id": event_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Evento non trovato")
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    return event


@api_router.delete("/admin/events/{event_id}")
async def delete_event(event_id: str, x_admin_password: str = Header(None)):
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    # also clean predictions referring to this event
    await db.events.delete_one({"id": event_id})
    await db.predictions.update_many({}, {"$pull": {"event_ids": event_id}})
    return {"ok": True}


@api_router.post("/admin/events/{event_id}/trigger")
async def trigger_event(event_id: str, x_admin_password: str = Header(None)):
    """Mark an event as occurred and assign points to all players who predicted it."""
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento non trovato")
    if event.get("triggered"):
        raise HTTPException(status_code=400, detail="Evento già assegnato")
    triggered_at = datetime.now(timezone.utc).isoformat()
    await db.events.update_one({"id": event_id}, {"$set": {"triggered": True, "triggered_at": triggered_at}})
    # find players that predicted it
    cursor = db.predictions.find({"event_ids": event_id}, {"_id": 0})
    affected = []
    async for pred in cursor:
        await db.players.update_one({"username": pred["username"]}, {"$inc": {"score": event["points"]}})
        affected.append(pred["username"])
    return {"ok": True, "affected_players": affected, "points": event["points"]}


@api_router.post("/admin/events/{event_id}/untrigger")
async def untrigger_event(event_id: str, x_admin_password: str = Header(None)):
    """Undo a triggered event (rollback points)."""
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Evento non trovato")
    if not event.get("triggered"):
        raise HTTPException(status_code=400, detail="Evento non era assegnato")
    await db.events.update_one({"id": event_id}, {"$set": {"triggered": False, "triggered_at": None}})
    cursor = db.predictions.find({"event_ids": event_id}, {"_id": 0})
    async for pred in cursor:
        await db.players.update_one({"username": pred["username"]}, {"$inc": {"score": -event["points"]}})
    return {"ok": True}


# Predictions
@api_router.post("/predictions")
async def submit_predictions(req: PredictionRequest):
    player = await db.players.find_one({"username": req.username}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Giocatore non trovato")
    # Check if any triggered events
    triggered_count = await db.events.count_documents({"triggered": True})
    if triggered_count > 0:
        raise HTTPException(status_code=400, detail="I pronostici sono chiusi: il matrimonio è già iniziato!")
    # Save or update predictions
    await db.predictions.update_one(
        {"username": req.username},
        {"$set": {
            "username": req.username,
            "event_ids": req.event_ids,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    return {"ok": True, "count": len(req.event_ids)}


@api_router.get("/predictions/{username}")
async def get_predictions(username: str):
    pred = await db.predictions.find_one({"username": username}, {"_id": 0})
    if not pred:
        return {"username": username, "event_ids": []}
    return pred


# Leaderboard
@api_router.get("/leaderboard")
async def leaderboard():
    players = await db.players.find({}, {"_id": 0}).sort("score", -1).to_list(500)
    return players


@api_router.get("/players/{username}")
async def get_player(username: str):
    player = await db.players.find_one({"username": username}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Giocatore non trovato")
    pred = await db.predictions.find_one({"username": username}, {"_id": 0})
    return {"player": player, "predictions": pred.get("event_ids", []) if pred else []}


@api_router.get("/players/{username}/profile")
async def get_player_profile(username: str):
    player = await db.players.find_one({"username": username}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Giocatore non trovato")
    pred = await db.predictions.find_one({"username": username}, {"_id": 0})
    predicted_ids = set(pred.get("event_ids", []) if pred else [])
    all_events = await db.events.find({}, {"_id": 0}).sort("triggered_at", -1).to_list(2000)

    triggered_predictions = []  # events the user predicted that have been triggered (history of awarded points)
    pending_predictions = []     # events the user predicted that haven't been triggered yet
    missed_events = []           # events triggered but NOT predicted by user (could have earned)

    for ev in all_events:
        if ev["id"] in predicted_ids:
            if ev.get("triggered"):
                triggered_predictions.append(ev)
            else:
                pending_predictions.append(ev)
        elif ev.get("triggered"):
            missed_events.append(ev)

    # Stats
    total_earned = sum(e["points"] for e in triggered_predictions if e["points"] > 0)
    total_lost = sum(e["points"] for e in triggered_predictions if e["points"] < 0)
    pending_potential = sum(e["points"] for e in pending_predictions)
    triggered_count = sum(1 for e in all_events if e.get("triggered"))
    hit_rate = (len(triggered_predictions) / triggered_count * 100) if triggered_count > 0 else 0

    # Player rank
    players = await db.players.find({}, {"_id": 0}).sort("score", -1).to_list(2000)
    rank = next((i + 1 for i, p in enumerate(players) if p["username"] == username), None)

    return {
        "player": player,
        "rank": rank,
        "total_players": len(players),
        "stats": {
            "total_earned": total_earned,
            "total_lost": total_lost,
            "pending_potential": pending_potential,
            "hit_rate": round(hit_rate, 1),
            "triggered_total": triggered_count,
        },
        "triggered_predictions": triggered_predictions,
        "pending_predictions": pending_predictions,
        "missed_events": missed_events,
    }


# Photos
@api_router.post("/photos")
async def upload_photo(
    file: UploadFile = File(...),
    uploader: str = Form(...),
    caption: str = Form("")
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Solo immagini consentite")
    data = await file.read()
    if len(data) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Immagine troppo grande (max 15MB)")
    ext = (file.filename.rsplit(".", 1)[-1] if "." in (file.filename or "") else "jpg").lower()
    path = f"{APP_NAME}/photos/{uuid.uuid4()}.{ext}"
    try:
        result = put_object(path, data, file.content_type)
    except Exception as e:
        logger.exception("Storage upload failed")
        raise HTTPException(status_code=500, detail=f"Upload fallito: {str(e)}")
    photo_id = str(uuid.uuid4())
    doc = {
        "id": photo_id,
        "storage_path": result["path"],
        "uploader": uploader,
        "caption": caption,
        "content_type": file.content_type,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_deleted": False,
    }
    await db.photos.insert_one(doc)
    return {"id": photo_id, "storage_path": result["path"]}


@api_router.get("/photos")
async def list_photos():
    photos = await db.photos.find({"is_deleted": False}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return photos


@api_router.get("/photos/file/{photo_id}")
async def get_photo_file(photo_id: str):
    record = await db.photos.find_one({"id": photo_id, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Foto non trovata")
    data, ct = get_object(record["storage_path"])
    return Response(content=data, media_type=record.get("content_type") or ct)


@api_router.delete("/admin/photos/{photo_id}")
async def delete_photo(photo_id: str, x_admin_password: str = Header(None)):
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Non autorizzato")
    await db.photos.update_one({"id": photo_id}, {"$set": {"is_deleted": True}})
    return {"ok": True}


# Stats
@api_router.get("/stats")
async def stats():
    players_count = await db.players.count_documents({})
    events_count = await db.events.count_documents({})
    triggered_count = await db.events.count_documents({"triggered": True})
    photos_count = await db.photos.count_documents({"is_deleted": False})
    return {
        "players": players_count,
        "events": events_count,
        "triggered_events": triggered_count,
        "photos": photos_count,
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # Seed events if empty
    count = await db.events.count_documents({})
    if count == 0:
        for ev in DEFAULT_EVENTS:
            event = Event(**ev)
            await db.events.insert_one(event.model_dump())
        logger.info(f"Seeded {len(DEFAULT_EVENTS)} default events")
    # Try init storage (don't block startup if fails)
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.warning(f"Storage init failed (will retry on demand): {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
