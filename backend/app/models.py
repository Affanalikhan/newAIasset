from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

Base = declarative_base()

class AssetCategory(str, Enum):
    CHARACTERS = "characters"
    ENVIRONMENTS = "environments"
    PROPS = "props"
    TEXTURES = "textures"
    UI = "ui"
    VFX = "vfx"

class ArtStyle(str, Enum):
    PIXEL = "pixel"
    REALISTIC = "realistic"
    CARTOON = "cartoon"
    FANTASY = "fantasy"
    SCIFI = "scifi"
    LOWPOLY = "lowpoly"
    PAINTERLY = "painterly"
    MINIMALIST = "minimalist"

class EngineType(str, Enum):
    UNITY = "unity"
    UNREAL = "unreal"
    GODOT = "godot"
    GENERIC = "generic"

# SQLAlchemy Models
class Asset(Base):
    __tablename__ = "assets"
    
    id = Column(String, primary_key=True, index=True)
    prompt = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    style = Column(String, nullable=False)
    dimensions = Column(String, nullable=False)
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    file_path = Column(String, nullable=False)
    file_url = Column(String, nullable=False)
    file_size = Column(Integer, default=0)
    is_generated = Column(Boolean, default=True)
    is_dataset = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    generation_time = Column(Float, nullable=True)
    model_used = Column(String, nullable=True)
    
class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)
    username = Column(String, unique=True, index=True, nullable=True)
    github_id = Column(String, unique=True, index=True, nullable=True)
    api_key = Column(String, unique=True, index=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    rate_limit_reset = Column(DateTime(timezone=True), nullable=True)
    requests_count = Column(Integer, default=0)

class GenerationRequest(Base):
    __tablename__ = "generation_requests"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=True)
    prompt = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    style = Column(String, nullable=False)
    dimensions = Column(String, nullable=False)
    model_used = Column(String, nullable=False)
    status = Column(String, default="pending")  # pending, processing, completed, failed
    error_message = Column(Text, nullable=True)
    asset_id = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

# Pydantic Models
class AssetCreate(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=1000)
    category: AssetCategory
    style: ArtStyle
    width: int = Field(ge=64, le=2048, default=512)
    height: int = Field(ge=64, le=2048, default=512)
    model: Optional[str] = Field(default="flux.schnell")

class AssetResponse(BaseModel):
    id: str
    prompt: str
    category: str
    style: str
    dimensions: str
    file_url: str
    file_size: int
    is_generated: bool
    is_dataset: bool
    created_at: datetime
    generation_time: Optional[float]
    model_used: Optional[str]
    
    class Config:
        from_attributes = True

class GenerateAssetRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=1000)
    width: int = Field(ge=64, le=2048, default=512)
    height: int = Field(ge=64, le=2048, default=512)
    model: Optional[str] = Field(default="flux.schnell")
    category: Optional[AssetCategory] = Field(default=AssetCategory.CHARACTERS)
    style: Optional[ArtStyle] = Field(default=ArtStyle.PIXEL)

class GenerateAssetResponse(BaseModel):
    asset_id: str
    imageUrl: str
    prompt: str
    category: str
    style: str
    dimensions: str
    generation_time: float
    model_used: str
    message: str

class DatasetInfo(BaseModel):
    name: str
    category: str
    file_count: int
    total_size: int
    download_url: str
    preview_images: List[str]
    description: str

class EngineExportRequest(BaseModel):
    asset_ids: List[str]
    engine: EngineType
    include_metadata: bool = True
    
class GitHubIntegrationRequest(BaseModel):
    action: str  # "sync", "push_assets", "create_branch"
    asset_ids: Optional[List[str]] = None
    branch_name: Optional[str] = None
    commit_message: Optional[str] = None

class UserCreate(BaseModel):
    email: Optional[str] = None
    username: Optional[str] = None
    github_id: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    email: Optional[str]
    username: Optional[str]
    github_id: Optional[str]
    api_key: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class ApiKeyResponse(BaseModel):
    api_key: str
    message: str

class HealthResponse(BaseModel):
    status: str
    database: str
    version: str
    uptime: float
    total_assets: int
    total_generations: int
