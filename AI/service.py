import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from AI.room_recommendation.embeddings import MODEL_VERSION, EmbeddingRequest, RoomEmbedder
from AI.roommate_recommendation.model import ScoreRequest, RoommateModel

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.roommate_model = None
    model_path = os.environ.get("AI_ROOMMATE_MODEL")
    if model_path:
        try:
            app.state.roommate_model = RoommateModel.load(Path(model_path))
        except (OSError, ValueError):
            logger.exception("Unable to load the roommate model")

    app.state.room_embedder = None
    try:
        embedder = RoomEmbedder()
        embedder.embed(["query: phòng trọ"])
        app.state.room_embedder = embedder
    except Exception:
        logger.exception("Unable to initialize the room embedding model")
    yield


app = FastAPI(title="TroDay AI", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def invalid_input(_request: Request, error: RequestValidationError) -> JSONResponse:
    detail = [
        {key: item[key] for key in ("loc", "msg", "type")}
        for item in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/health")
def health(request: Request) -> dict[str, str | None]:
    roommate_model = request.app.state.roommate_model
    return {
        "embeddingVersion": MODEL_VERSION if request.app.state.room_embedder else None,
        "roommateModelVersion": roommate_model.modelVersion if roommate_model else None,
        "roommateFeatureVersion": roommate_model.featureVersion if roommate_model else None,
    }


@app.get("/ready")
def ready(request: Request) -> dict[str, str]:
    if request.app.state.room_embedder is None:
        raise HTTPException(status_code=503, detail="Room embedding model is unavailable")
    return {"status": "ready", "embeddingVersion": MODEL_VERSION}


@app.post("/embed")
def embed(body: EmbeddingRequest, request: Request) -> dict:
    embedder = request.app.state.room_embedder
    if embedder is None:
        raise HTTPException(status_code=503, detail="Room embedding model is unavailable")
    return {"modelVersion": MODEL_VERSION, "vectors": embedder.embed(body.texts)}


@app.post("/roommates/score")
def roommate_scores(body: ScoreRequest, request: Request) -> dict:
    model = request.app.state.roommate_model
    if model is None:
        raise HTTPException(status_code=503, detail="Roommate model is unavailable")
    return {"modelVersion": model.modelVersion, "scores": [model.score(row) for row in body.features]}
