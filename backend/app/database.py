from sqlalchemy import create_engine, MetaData
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from databases import Database
import os
from dotenv import load_dotenv

load_dotenv()

# Database URL from environment or default to SQLite
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./genart_assets.db")

# SQLAlchemy engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

# Session maker
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Async database connection for FastAPI
database = Database(DATABASE_URL)

# Metadata for async queries
metadata = MetaData()

# Base for models
Base = declarative_base()

# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Async dependency for database
async def get_database():
    return database

# Database initialization
async def init_database():
    """Initialize database with sample datasets"""
    
    # Create sample dataset entries if they don't exist
    sample_datasets = [
        {
            "name": "Fantasy Characters Pack",
            "category": "characters",
            "description": "A collection of fantasy character sprites including knights, mages, and warriors",
            "file_count": 25,
            "preview_files": ["knight_01.png", "mage_02.png", "warrior_03.png"]
        },
        {
            "name": "Environment Textures",
            "category": "environments",
            "description": "Seamless textures for various environments including forests, dungeons, and cities",
            "file_count": 40,
            "preview_files": ["forest_bark.png", "stone_wall.png", "grass_ground.png"]
        },
        {
            "name": "Weapon Collection",
            "category": "props",
            "description": "Medieval and fantasy weapons including swords, axes, and magical staves",
            "file_count": 30,
            "preview_files": ["sword_steel.png", "axe_iron.png", "staff_magic.png"]
        },
        {
            "name": "UI Elements Pack",
            "category": "ui",
            "description": "Game UI elements including buttons, panels, and icons",
            "file_count": 50,
            "preview_files": ["button_normal.png", "panel_wood.png", "icon_health.png"]
        },
        {
            "name": "Particle Effects",
            "category": "vfx",
            "description": "Visual effects and particle textures for magic, fire, and explosions",
            "file_count": 20,
            "preview_files": ["fire_particle.png", "magic_spark.png", "explosion_smoke.png"]
        },
        {
            "name": "Seamless Patterns",
            "category": "textures",
            "description": "Tileable texture patterns for backgrounds and surfaces",
            "file_count": 35,
            "preview_files": ["brick_pattern.png", "wood_grain.png", "metal_rust.png"]
        }
    ]
    
    return sample_datasets
