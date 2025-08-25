from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
import uuid
import time
from datetime import datetime
from pathlib import Path

from ..database import get_db, database
from ..models import (
    GenerateAssetRequest, 
    GenerateAssetResponse, 
    Asset, 
    GenerationRequest,
    AssetCategory,
    ArtStyle
)
from ..services.ai_generation import ai_service

router = APIRouter()

@router.post("/generate-asset", response_model=GenerateAssetResponse)
async def generate_asset(
    request: GenerateAssetRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Generate a new graphical asset using AI"""
    
    try:
        # Create generation request record
        generation_id = str(uuid.uuid4())
        generation_request = GenerationRequest(
            id=generation_id,
            prompt=request.prompt,
            category=request.category.value if request.category else "characters",
            style=request.style.value if request.style else "pixel",
            dimensions=f"{request.width}x{request.height}",
            model_used=request.model or "flux.schnell",
            status="processing"
        )
        
        db.add(generation_request)
        db.commit()
        
        # Build enhanced prompt
        enhanced_prompt = ai_service.build_enhanced_prompt(
            request.prompt, 
            request.style.value if request.style else "pixel",
            request.category.value if request.category else "characters"
        )
        
        # Generate the asset
        file_path, file_url, generation_time = await ai_service.generate_asset(
            enhanced_prompt,
            request.width,
            request.height,
            request.model or "flux.schnell",
            request.style.value if request.style else "pixel",
            request.category.value if request.category else "characters"
        )
        
        # Create asset record
        asset_id = str(uuid.uuid4())
        asset = Asset(
            id=asset_id,
            prompt=request.prompt,
            category=request.category.value if request.category else "characters",
            style=request.style.value if request.style else "pixel",
            dimensions=f"{request.width}x{request.height}",
            width=request.width,
            height=request.height,
            file_path=file_path,
            file_url=file_url,
            file_size=Path(file_path).stat().st_size if Path(file_path).exists() else 0,
            is_generated=True,
            is_dataset=False,
            generation_time=generation_time,
            model_used=request.model or "flux.schnell"
        )
        
        db.add(asset)
        
        # Update generation request
        generation_request.status = "completed"
        generation_request.asset_id = asset_id
        generation_request.completed_at = datetime.utcnow()
        
        db.commit()
        
        return GenerateAssetResponse(
            asset_id=asset_id,
            imageUrl=file_url,
            prompt=request.prompt,
            category=request.category.value if request.category else "characters",
            style=request.style.value if request.style else "pixel",
            dimensions=f"{request.width}x{request.height}",
            generation_time=generation_time,
            model_used=request.model or "flux.schnell",
            message="Asset generated successfully!"
        )
        
    except Exception as e:
        # Update generation request with error
        if 'generation_request' in locals():
            generation_request.status = "failed"
            generation_request.error_message = str(e)
            db.commit()
        
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate asset: {str(e)}"
        )

@router.post("/imagegen", response_model=dict)
async def imagegen_compatibility(
    request: GenerateAssetRequest,
    db: Session = Depends(get_db)
):
    """Compatibility endpoint for existing frontend"""
    
    result = await generate_asset(request, BackgroundTasks(), db)
    
    return {
        "imageUrl": result.imageUrl,
        "asset_id": result.asset_id,
        "generation_time": result.generation_time
    }

@router.get("/generation-status/{generation_id}")
async def get_generation_status(generation_id: str, db: Session = Depends(get_db)):
    """Get the status of a generation request"""
    
    generation = db.query(GenerationRequest).filter(GenerationRequest.id == generation_id).first()
    
    if not generation:
        raise HTTPException(status_code=404, detail="Generation request not found")
    
    response = {
        "id": generation.id,
        "status": generation.status,
        "prompt": generation.prompt,
        "category": generation.category,
        "style": generation.style,
        "created_at": generation.created_at,
        "completed_at": generation.completed_at
    }
    
    if generation.asset_id:
        asset = db.query(Asset).filter(Asset.id == generation.asset_id).first()
        if asset:
            response["asset"] = {
                "id": asset.id,
                "file_url": asset.file_url,
                "dimensions": asset.dimensions,
                "file_size": asset.file_size
            }
    
    if generation.error_message:
        response["error"] = generation.error_message
    
    return response

@router.get("/models")
async def get_available_models():
    """Get list of available AI models"""
    
    models = [
        {
            "id": "flux.schnell",
            "name": "Flux Schnell",
            "description": "Fast generation model, good for quick iterations",
            "max_resolution": "1024x1024",
            "avg_time": "10-15 seconds",
            "recommended_for": ["prototyping", "quick_iterations"]
        },
        {
            "id": "flux.dev",
            "name": "Flux Dev",
            "description": "Higher quality model with better detail",
            "max_resolution": "1024x1024",
            "avg_time": "30-45 seconds",
            "recommended_for": ["final_assets", "high_quality"]
        },
        {
            "id": "dall-e-3",
            "name": "DALL-E 3",
            "description": "OpenAI's latest image generation model",
            "max_resolution": "1024x1024",
            "avg_time": "20-30 seconds",
            "recommended_for": ["creative_concepts", "artistic_styles"]
        },
        {
            "id": "stable-diffusion",
            "name": "Stable Diffusion",
            "description": "Open source model with consistent results",
            "max_resolution": "768x768",
            "avg_time": "15-25 seconds",
            "recommended_for": ["consistent_style", "batch_generation"]
        }
    ]
    
    return {"models": models}

@router.get("/styles")
async def get_art_styles():
    """Get available art styles with descriptions"""
    
    styles = [
        {
            "id": "pixel",
            "name": "Pixel Art",
            "description": "16-bit inspired retro gaming aesthetic",
            "preview_prompt": "A pixelated knight character with shield",
            "best_for": ["indie_games", "retro_style", "mobile_games"]
        },
        {
            "id": "realistic",
            "name": "Realistic",
            "description": "Photorealistic, highly detailed rendering",
            "preview_prompt": "A realistic medieval sword with intricate details",
            "best_for": ["AAA_games", "cinematics", "high_fidelity"]
        },
        {
            "id": "cartoon",
            "name": "Cartoon",
            "description": "Stylized cartoon with vibrant colors",
            "preview_prompt": "A colorful cartoon character with exaggerated features",
            "best_for": ["family_games", "mobile_games", "casual_games"]
        },
        {
            "id": "fantasy",
            "name": "Fantasy",
            "description": "Magical fantasy art with epic atmosphere",
            "preview_prompt": "A magical fantasy creature in an enchanted forest",
            "best_for": ["RPG_games", "fantasy_games", "adventure_games"]
        },
        {
            "id": "scifi",
            "name": "Sci-Fi",
            "description": "Futuristic technology and space age design",
            "preview_prompt": "A futuristic spacecraft with glowing engines",
            "best_for": ["space_games", "cyberpunk", "futuristic_games"]
        },
        {
            "id": "lowpoly",
            "name": "Low Poly",
            "description": "Geometric low polygon 3D style",
            "preview_prompt": "A low poly mountain landscape with simple geometry",
            "best_for": ["mobile_games", "VR_games", "performance_optimized"]
        },
        {
            "id": "painterly",
            "name": "Painterly",
            "description": "Digital painting with artistic brushstrokes",
            "preview_prompt": "A hand-painted landscape with visible brush strokes",
            "best_for": ["artistic_games", "narrative_games", "unique_aesthetics"]
        },
        {
            "id": "minimalist",
            "name": "Minimalist",
            "description": "Clean, simple design with minimal elements",
            "preview_prompt": "A simple geometric shape with clean lines",
            "best_for": ["puzzle_games", "UI_elements", "clean_design"]
        }
    ]
    
    return {"styles": styles}

@router.get("/categories")
async def get_asset_categories():
    """Get available asset categories with descriptions"""
    
    categories = [
        {
            "id": "characters",
            "name": "Characters",
            "description": "Player characters, NPCs, enemies, and sprites",
            "icon": "👤",
            "examples": ["heroes", "villains", "monsters", "NPCs"]
        },
        {
            "id": "environments",
            "name": "Environments",
            "description": "Backgrounds, landscapes, and scene elements",
            "icon": "🌍",
            "examples": ["forests", "dungeons", "cities", "landscapes"]
        },
        {
            "id": "props",
            "name": "Props",
            "description": "Items, weapons, furniture, and objects",
            "icon": "⚔️",
            "examples": ["weapons", "tools", "furniture", "collectibles"]
        },
        {
            "id": "textures",
            "name": "Textures",
            "description": "Surface materials and seamless patterns",
            "icon": "🎨",
            "examples": ["wood", "stone", "metal", "fabric"]
        },
        {
            "id": "ui",
            "name": "UI Elements",
            "description": "Interface components and HUD elements",
            "icon": "📱",
            "examples": ["buttons", "panels", "icons", "frames"]
        },
        {
            "id": "vfx",
            "name": "Visual Effects",
            "description": "Particle effects and magical elements",
            "icon": "✨",
            "examples": ["explosions", "magic", "particles", "energy"]
        }
    ]
    
    return {"categories": categories}
