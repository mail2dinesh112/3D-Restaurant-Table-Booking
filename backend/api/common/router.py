################################################
# Author                : DINESHKUMAR A
# Created Date          : 09th MAY, 2026
# Last Date Modified    : 09th MAY, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : This file is used to define the common routes.
################################################

import os
import asyncio
import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError

from api.common.errors import APIError
from api.common.session import Session, engine
from api.reservations.routes import router as reservations_router
from api.reservations.service import cleanup_expired_holds


logger = logging.getLogger(__name__)

# Importing API routes




environ = os.getenv("APP_ENV", "development").strip().lower()
if environ in {"dev", "local"}:
    environ = "development"
if environ not in {"development", "test", "production"}:
    raise RuntimeError("APP_ENV must be development, test, or production.")


def _environment_flag(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default

    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise RuntimeError(f"{name} must be a boolean value.")


is_swagger_enabled = _environment_flag(
    "IS_SWAGGER_ENABLED",
    default=environ == "development",
)
servers = []
cors_allow_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOW_ORIGINS", "").split(",")
    if origin.strip()
]

if "*" in cors_allow_origins:
    raise RuntimeError("CORS_ALLOW_ORIGINS must contain explicit browser origins.")

if not cors_allow_origins and environ == "development":
    cors_allow_origins = [
        "http://localhost:5173",
    ]

if environ == "development" and is_swagger_enabled:
    servers = [
        {"url": "http://localhost:8000", "description": "localhost"},
    ]


async def _cleanup_expired_holds():
    while True:
        await asyncio.sleep(60)
        db = Session()
        try:
            expired_count = cleanup_expired_holds(db)
            if expired_count:
                logger.info("Marked %s expired reservation holds.", expired_count)
        except Exception:
            db.rollback()
            logger.exception("Could not clean up expired reservation holds.")
        finally:
            db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting the restaurant reservation API.")
    cleanup_task = None
    try:
        with engine.connect() as connection:
            existing_tables = set(inspect(connection).get_table_names())
    except SQLAlchemyError as error:
        logger.exception("Could not check whether reservation tables are migrated.")
        raise RuntimeError("Database connectivity is required to start the API.") from error

    required_tables = {
        "restaurants",
        "dining_tables",
        "restaurant_scene_config",
        "booking_client_sessions",
        "table_holds",
        "bookings",
    }
    missing_tables = required_tables - existing_tables
    if missing_tables:
        missing = ", ".join(sorted(missing_tables))
        raise RuntimeError(
            f"Reservation schema is incomplete ({missing}); apply database migrations first."
        )

    cleanup_task = asyncio.create_task(_cleanup_expired_holds())

    try:
        yield
    finally:
        if cleanup_task is not None:
            cleanup_task.cancel()
            try:
                await cleanup_task
            except asyncio.CancelledError:
                pass
        logger.info("Shutting down the restaurant reservation API.")


# Initialize FastAPI application
app = FastAPI(
    title="3D-Restaurant-Table-Reservation-System API",
    version="0.0.1",
    description="💰 3D-Restaurant-Table-Reservation-System API - Interactions with FastAPI 🚀",
    docs_url="/api/docs" if is_swagger_enabled else None,
    redoc_url="/api/redoc" if is_swagger_enabled else None,
    openapi_url="/api/openapi.json" if is_swagger_enabled else None,
    lifespan=lifespan,
    servers=servers,
    openapi_tags=[
        {
            "name": "Unauthorized API",
            "description": " 🚫 Access Control-> Open to the public, no authentication required, Security-> No security restrictions, Usage-> Used for public information like weather, news, or open search APIs",
        },
        {
            "name": "Authorized API",
            "description": "   🔐 Access Control-> Requires authentication (JWT, OAuth, API key), Security-> Enforces user identity and permissions, Usage-> Used for protected operations like user data, payments, or admin tasks",
        }
    ],
)

# Include API routes
app.include_router(reservations_router)


@app.get("/health", include_in_schema=False)
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logger.exception("Database readiness check failed.")
        return JSONResponse(
            status_code=503,
            content={"status": "unavailable"},
        )

    return {"status": "ok"}




@app.exception_handler(APIError)
async def handle_api_error(_request: Request, error: APIError):
    return JSONResponse(
        status_code=error.status_code,
        content={
            "message": error.message,
            "data": None,
            "code": error.code,
        },
    )


@app.exception_handler(RequestValidationError)
async def handle_request_validation_error(
    _request: Request,
    _error: RequestValidationError,
):
    return JSONResponse(
        status_code=422,
        content={
            "message": "Request validation failed.",
            "data": None,
            "code": "VALIDATION_ERROR",
        },
    )


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, error: Exception):
    logger.error(
        "Unhandled API exception for %s %s",
        request.method,
        request.url.path,
        exc_info=(type(error), error, error.__traceback__),
    )
    return JSONResponse(
        status_code=500,
        content={
            "message": "An unexpected server error occurred.",
            "data": None,
            "code": "INTERNAL_ERROR",
        },
    )


# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_allow_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "X-Hold-Session"],
)
