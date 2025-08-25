from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pathlib import Path
import os

from ..database import get_db
from ..models import Asset, AssetResponse, DatasetInfo
from ..services.ai_generation import ai_service

router = APIRouter()

@router.get("/", response_model=List[AssetResponse])
async def get_assets(
    category: Optional[str] = Query(None),
    style: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """Get list of generated assets with optional filtering"""
    
    query = db.query(Asset)
    
    if category:
        query = query.filter(Asset.category == category)
    
    if style:
        query = query.filter(Asset.style == style)
    
    # Order by creation date, newest first
    query = query.order_by(Asset.created_at.desc())
    
    # Apply pagination
    assets = query.offset(offset).limit(limit).all()
    
    return [AssetResponse.from_orm(asset) for asset in assets]

@router.get("/{asset_id}", response_model=AssetResponse)
async def get_asset(asset_id: str, db: Session = Depends(get_db)):
    """Get a specific asset by ID"""
    
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    return AssetResponse.from_orm(asset)

@router.delete("/{asset_id}")
async def delete_asset(asset_id: str, db: Session = Depends(get_db)):
    """Delete an asset and its associated file"""
    
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Delete the file if it exists
    try:
        file_path = Path(asset.file_path)
        if file_path.exists():
            file_path.unlink()
    except Exception as e:
        print(f"Warning: Could not delete file {asset.file_path}: {e}")
    
    # Delete from database
    db.delete(asset)
    db.commit()
    
    return {"message": "Asset deleted successfully"}

@router.get("/datasets/list", response_model=List[DatasetInfo])
async def list_datasets():
    """Get list of available pre-existing asset datasets"""
    
    datasets_dir = Path("storage/datasets")
    datasets_dir.mkdir(parents=True, exist_ok=True)
    
    # Ensure sample datasets exist
    await _create_sample_datasets(datasets_dir)
    
    datasets = []
    
    for category_dir in datasets_dir.iterdir():
        if not category_dir.is_dir():
            continue
            
        # Get all image files in the directory
        image_files = []
        total_size = 0
        
        for file_path in category_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in ['.png', '.jpg', '.jpeg', '.gif']:
                relative_path = f"/static/datasets/{file_path.relative_to(datasets_dir).as_posix()}"
                image_files.append(relative_path)
                total_size += file_path.stat().st_size
        
        # Get preview images (first 3)
        preview_images = image_files[:3]
        
        # Create dataset info
        dataset_info = DatasetInfo(
            name=category_dir.name.replace("_", " ").title(),
            category=category_dir.name,
            file_count=len(image_files),
            total_size=total_size,
            download_url=f"/api/downloads/dataset/{category_dir.name}",
            preview_images=preview_images,
            description=f"Collection of {category_dir.name} assets for game development"
        )
        
        datasets.append(dataset_info)
    
    return datasets

@router.get("/datasets/{category}")
async def get_dataset_files(category: str):
    """Get all files in a specific dataset category"""
    
    category_dir = Path("storage/datasets") / category
    
    if not category_dir.exists():
        raise HTTPException(status_code=404, detail="Dataset category not found")
    
    files = []
    for file_path in category_dir.rglob("*"):
        if file_path.is_file() and file_path.suffix.lower() in ['.png', '.jpg', '.jpeg', '.gif']:
            relative_path = f"/static/datasets/{file_path.relative_to(Path('storage/datasets')).as_posix()}"
            files.append({
                "name": file_path.name,
                "url": relative_path,
                "size": file_path.stat().st_size,
                "modified": file_path.stat().st_mtime
            })
    
    return {
        "category": category,
        "files": files,
        "total_files": len(files)
    }

@router.get("/stats")
async def get_asset_stats(db: Session = Depends(get_db)):
    """Get statistics about generated assets"""
    
    total_assets = db.query(Asset).count()
    generated_assets = db.query(Asset).filter(Asset.is_generated == True).count()
    dataset_assets = db.query(Asset).filter(Asset.is_dataset == True).count()
    
    # Category breakdown
    category_stats = {}
    for category in ["characters", "environments", "props", "textures", "ui", "vfx"]:
        count = db.query(Asset).filter(Asset.category == category).count()
        category_stats[category] = count
    
    # Style breakdown
    style_stats = {}
    for style in ["pixel", "realistic", "cartoon", "fantasy", "scifi", "lowpoly", "painterly", "minimalist"]:
        count = db.query(Asset).filter(Asset.style == style).count()
        style_stats[style] = count
    
    return {
        "total_assets": total_assets,
        "generated_assets": generated_assets,
        "dataset_assets": dataset_assets,
        "category_breakdown": category_stats,
        "style_breakdown": style_stats
    }

async def _create_sample_datasets(datasets_dir: Path):
    """Create sample dataset files if they don't exist"""
    
    categories = {
        "characters": [
            "knight_armor.png", "mage_robes.png", "warrior_sword.png",
            "archer_bow.png", "rogue_cloak.png", "paladin_shield.png"
        ],
        "environments": [
            "forest_background.png", "dungeon_walls.png", "castle_interior.png",
            "mountain_vista.png", "beach_scene.png", "cave_entrance.png"
        ],
        "props": [
            "steel_sword.png", "magic_staff.png", "wooden_chest.png",
            "health_potion.png", "ancient_key.png", "spell_book.png"
        ],
        "textures": [
            "stone_brick.png", "wood_planks.png", "metal_rust.png",
            "grass_ground.png", "water_surface.png", "sand_dunes.png"
        ],
        "ui": [
            "button_normal.png", "button_hover.png", "panel_wood.png",
            "health_bar.png", "mana_orb.png", "inventory_slot.png"
        ],
        "vfx": [
            "fire_particle.png", "magic_sparkle.png", "explosion_smoke.png",
            "lightning_bolt.png", "healing_glow.png", "poison_cloud.png"
        ]
    }
    
    for category, filenames in categories.items():
        category_dir = datasets_dir / category
        category_dir.mkdir(exist_ok=True)
        
        for filename in filenames:
            file_path = category_dir / filename
            
            if not file_path.exists():
                # Generate a sample asset for this dataset item
                prompt = filename.replace("_", " ").replace(".png", "")
                await ai_service._generate_placeholder(
                    prompt, 256, 256, file_path, "fantasy", category
                )
