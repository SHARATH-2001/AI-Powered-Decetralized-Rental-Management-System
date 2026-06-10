"""
main.py — ResiRent FastAPI application entry point.

Registers all routers, configures CORS for frontend dev server,
and initialises the database on startup.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database import engine, Base
import models  # noqa: F401 — ensure models are registered before table creation

from routes import user as user_router
from routes import property as property_router
from routes import rental as rental_router
from ai.model import predict_tenant_score
import schemas

# ─── Create all database tables on startup ────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ─── FastAPI app instance ─────────────────────────────────────────────────────
app = FastAPI(
    title="ResiRent API",
    description="AI-Powered Decentralized Rental Management System",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS — allow Vite dev server ────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite default
        "http://localhost:3000",   # Alternative
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Route Registration ───────────────────────────────────────────────────────
app.include_router(user_router.router)          # /register, /login, /me
app.include_router(property_router.router)      # /property/*
app.include_router(rental_router.router)        # /rental/*


# ─── Standalone AI Score Endpoint ─────────────────────────────────────────────
@app.post("/ai/score", response_model=schemas.AIScoreOutput, tags=["AI"])
def compute_ai_score(data: schemas.AIScoreInput):
    """
    Standalone endpoint to compute AI tenant score.
    Useful for testing the model independently.
    """
    result = predict_tenant_score({
        "income": data.income,
        "credit_score": data.credit_score,
        "rental_history_years": data.rental_history_years,
    })
    return schemas.AIScoreOutput(**result)


# ─── Health Check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["System"])
def health_check():
    """API health check endpoint."""
    return {"status": "ok", "service": "ResiRent API", "version": "1.0.0"}


@app.get("/", tags=["System"])
def root():
    """Root endpoint — redirects to docs."""
    return JSONResponse({"message": "Welcome to ResiRent API. Visit /docs for API documentation."})
