import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.routes import router
from app.config import Settings, get_settings
from app.errors import install_error_handlers
from app.services.intent.service import IntentService
from app.services.transcription import WhisperEngine

log = logging.getLogger("foundationspeech")


def create_app(settings: Settings | None = None, whisper: WhisperEngine | None = None, intent: IntentService | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.settings = settings
        app.state.whisper = whisper or WhisperEngine(settings)
        app.state.intent = intent or IntentService()
        log.info("intent engine: %s; transcription: %s", app.state.intent.engine, app.state.whisper.status()["state"])
        if settings.whisper_preload and app.state.whisper.status()["available"]:
            threading.Thread(target=app.state.whisper.load, daemon=True).start()
        yield

    app = FastAPI(
        title="FoundationSpeech API",
        version=__version__,
        lifespan=lifespan,
        docs_url="/api/docs",
        redoc_url=None,
        openapi_url="/api/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "Accept"],
    )
    install_error_handlers(app)
    app.include_router(router)
    return app


app = create_app()
