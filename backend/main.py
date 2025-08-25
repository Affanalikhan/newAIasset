from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import os
import time
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables first
load_dotenv()

# Import routers
from app.routers import assets, ai_generation, downloads, github_integration, auth
from app.database import engine, database, get_db
from app.models import Base, Asset, GenerationRequest

# Create database tables
Base.metadata.create_all(bind=engine)

# Global startup time for uptime calculation
STARTUP_TIME = time.time()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await database.connect()
    
    # Create storage directories
    os.makedirs("storage/uploads", exist_ok=True)
    os.makedirs("storage/assets", exist_ok=True)
    os.makedirs("storage/datasets", exist_ok=True)
    os.makedirs("storage/exports", exist_ok=True)
    
    yield
    
    # Shutdown
    await database.disconnect()

# Create FastAPI app
app = FastAPI(
    title="AI Graphical Asset Generator API",
    description="Backend API for generating and managing AI-powered graphical assets",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://genart-palette-play.lovable.app",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory="storage"), name="static")

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(ai_generation.router, prefix="/api", tags=["AI Generation"])
app.include_router(assets.router, prefix="/api/assets", tags=["Asset Management"])
app.include_router(downloads.router, prefix="/api/downloads", tags=["Downloads"])
app.include_router(github_integration.router, prefix="/api/github", tags=["GitHub Integration"])

@app.get("/")
async def root():
    return {
        "message": "AI Graphical Asset Generator API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "generate_asset": "/api/generate-asset",
            "assets": "/api/assets",
            "downloads": "/api/downloads",
            "github": "/api/github",
            "auth": "/api/auth"
        }
    }

@app.get("/health")
async def health_check(db: Session = Depends(get_db)):
    try:
        # Check database connection
        db.execute("SELECT 1")
        db_status = "connected"
    except:
        db_status = "disconnected"
    
    # Get uptime
    uptime = time.time() - STARTUP_TIME
    
    # Get asset counts
    try:
        total_assets = db.query(Asset).count()
        total_generations = db.query(GenerationRequest).count()
    except:
        total_assets = 0
        total_generations = 0
    
    return {
        "status": "healthy",
        "database": db_status,
        "version": "1.0.0",
        "uptime": uptime,
        "total_assets": total_assets,
        "total_generations": total_generations
    }

# Legacy endpoints for backward compatibility
@app.get("/api/engines")
async def get_engines():
    return {
        "engines": [
            {"name": "Unity", "formats": ["png", "jpg", "tga"], "notes": "Drag-and-drop into project Assets."},
            {"name": "Unreal", "formats": ["png", "jpg", "tga"], "notes": "Import via Content Browser."},
            {"name": "Godot", "formats": ["png", "jpg"], "notes": "Place under res:// and load in scenes."},
        ]
    }

@app.get("/api/github-url")
async def get_github_url():
    return {"url": "https://github.com/Affanalikhan/genart-palette-play"}

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 8000))
    debug = os.getenv("DEBUG", "True").lower() == "true"
    
    uvicorn.run(
        "main:app", 
        host=host, 
        port=port, 
        reload=debug,
        log_level="info"
    )


