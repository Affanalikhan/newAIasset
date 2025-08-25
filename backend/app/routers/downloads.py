from fastapi import APIRouter, HTTPException, Depends, Response
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from typing import List
from pathlib import Path
import zipfile
import io
import json
import os
from datetime import datetime

from ..database import get_db
from ..models import Asset, EngineExportRequest, EngineType

router = APIRouter()

@router.get("/asset/{asset_id}")
async def download_asset(asset_id: str, db: Session = Depends(get_db)):
    """Download a specific asset file"""
    
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    file_path = Path(asset.file_path)
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Asset file not found")
    
    # Generate appropriate filename
    filename = f"{asset.category}_{asset.style}_{asset.id[:8]}.png"
    
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type="image/png"
    )

@router.get("/dataset/{category}")
async def download_dataset(category: str):
    """Download all assets from a specific dataset category as a ZIP file"""
    
    datasets_dir = Path("storage/datasets")
    category_dir = datasets_dir / category
    
    if not category_dir.exists():
        raise HTTPException(status_code=404, detail="Dataset category not found")
    
    # Create ZIP file in memory
    zip_buffer = io.BytesIO()
    
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        # Add all files from the category directory
        for file_path in category_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in ['.png', '.jpg', '.jpeg', '.gif']:
                # Add file to ZIP with relative path
                arcname = file_path.relative_to(category_dir)
                zip_file.write(file_path, arcname)
        
        # Add metadata file
        metadata = {
            "category": category,
            "generated_at": datetime.utcnow().isoformat(),
            "files": [],
            "engine_compatibility": {
                "unity": "Place files in Assets folder",
                "unreal": "Import via Content Browser",
                "godot": "Place in res:// directory"
            }
        }
        
        for file_path in category_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in ['.png', '.jpg', '.jpeg', '.gif']:
                metadata["files"].append({
                    "name": file_path.name,
                    "size": file_path.stat().st_size,
                    "dimensions": "256x256"  # You could read actual dimensions here
                })
        
        # Add metadata.json to ZIP
        zip_file.writestr("metadata.json", json.dumps(metadata, indent=2))
    
    zip_buffer.seek(0)
    
    return StreamingResponse(
        io.BytesIO(zip_buffer.read()),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={category}_dataset.zip"}
    )

@router.post("/export-for-engine")
async def export_for_engine(
    export_request: EngineExportRequest,
    db: Session = Depends(get_db)
):
    """Export selected assets in a format optimized for specific game engines"""
    
    # Get assets
    assets = db.query(Asset).filter(Asset.id.in_(export_request.asset_ids)).all()
    
    if not assets:
        raise HTTPException(status_code=404, detail="No assets found with provided IDs")
    
    # Create ZIP file in memory
    zip_buffer = io.BytesIO()
    
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        
        # Engine-specific folder structure
        engine_structure = _get_engine_folder_structure(export_request.engine)
        
        for asset in assets:
            file_path = Path(asset.file_path)
            
            if file_path.exists():
                # Determine target path based on engine
                target_path = _get_engine_asset_path(asset, export_request.engine, engine_structure)
                zip_file.write(file_path, target_path)
        
        # Add engine-specific metadata and configuration files
        if export_request.include_metadata:
            metadata = _generate_engine_metadata(assets, export_request.engine)
            
            if export_request.engine == EngineType.UNITY:
                # Unity .meta files and import settings
                for asset in assets:
                    meta_content = _generate_unity_meta_file(asset)
                    target_path = _get_engine_asset_path(asset, export_request.engine, engine_structure)
                    zip_file.writestr(f"{target_path}.meta", meta_content)
                
                # Add Unity import settings
                zip_file.writestr("Assets/ImportSettings.txt", _generate_unity_import_guide())
            
            elif export_request.engine == EngineType.UNREAL:
                # Unreal Engine import configuration
                zip_file.writestr("Content/ImportConfig.json", json.dumps(metadata, indent=2))
                zip_file.writestr("Content/README.txt", _generate_unreal_import_guide())
            
            elif export_request.engine == EngineType.GODOT:
                # Godot import files
                for asset in assets:
                    import_content = _generate_godot_import_file(asset)
                    target_path = _get_engine_asset_path(asset, export_request.engine, engine_structure)
                    zip_file.writestr(f"{target_path}.import", import_content)
                
                zip_file.writestr("project.godot.example", _generate_godot_project_settings())
            
            # General metadata file
            zip_file.writestr("asset_metadata.json", json.dumps(metadata, indent=2))
    
    zip_buffer.seek(0)
    
    engine_name = export_request.engine.value
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"genart_assets_{engine_name}_{timestamp}.zip"
    
    return StreamingResponse(
        io.BytesIO(zip_buffer.read()),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/all-assets")
async def download_all_assets(db: Session = Depends(get_db)):
    """Download all generated assets as a ZIP file"""
    
    assets = db.query(Asset).filter(Asset.is_generated == True).all()
    
    if not assets:
        raise HTTPException(status_code=404, detail="No generated assets found")
    
    # Create ZIP file in memory
    zip_buffer = io.BytesIO()
    
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        
        # Organize by category
        for asset in assets:
            file_path = Path(asset.file_path)
            
            if file_path.exists():
                # Create organized folder structure
                folder_name = f"{asset.category}/{asset.style}"
                filename = f"{asset.prompt[:30].replace(' ', '_')}_{asset.id[:8]}.png"
                target_path = f"{folder_name}/{filename}"
                
                zip_file.write(file_path, target_path)
        
        # Add comprehensive metadata
        metadata = {
            "export_info": {
                "generated_at": datetime.utcnow().isoformat(),
                "total_assets": len(assets),
                "categories": list(set(asset.category for asset in assets)),
                "styles": list(set(asset.style for asset in assets))
            },
            "assets": [
                {
                    "id": asset.id,
                    "prompt": asset.prompt,
                    "category": asset.category,
                    "style": asset.style,
                    "dimensions": asset.dimensions,
                    "file_size": asset.file_size,
                    "generated_at": asset.created_at.isoformat(),
                    "model_used": asset.model_used
                }
                for asset in assets
            ]
        }
        
        zip_file.writestr("metadata.json", json.dumps(metadata, indent=2))
        zip_file.writestr("README.txt", _generate_download_readme())
    
    zip_buffer.seek(0)
    
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"genart_all_assets_{timestamp}.zip"
    
    return StreamingResponse(
        io.BytesIO(zip_buffer.read()),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

def _get_engine_folder_structure(engine: EngineType) -> dict:
    """Get the recommended folder structure for each engine"""
    
    structures = {
        EngineType.UNITY: {
            "characters": "Assets/Characters",
            "environments": "Assets/Environments", 
            "props": "Assets/Props",
            "textures": "Assets/Textures",
            "ui": "Assets/UI",
            "vfx": "Assets/VFX"
        },
        EngineType.UNREAL: {
            "characters": "Content/Characters",
            "environments": "Content/Environments",
            "props": "Content/Props", 
            "textures": "Content/Textures",
            "ui": "Content/UI",
            "vfx": "Content/VFX"
        },
        EngineType.GODOT: {
            "characters": "res://assets/characters",
            "environments": "res://assets/environments",
            "props": "res://assets/props",
            "textures": "res://assets/textures", 
            "ui": "res://assets/ui",
            "vfx": "res://assets/vfx"
        },
        EngineType.GENERIC: {
            "characters": "characters",
            "environments": "environments",
            "props": "props",
            "textures": "textures",
            "ui": "ui", 
            "vfx": "vfx"
        }
    }
    
    return structures.get(engine, structures[EngineType.GENERIC])

def _get_engine_asset_path(asset: Asset, engine: EngineType, structure: dict) -> str:
    """Get the target path for an asset in the engine's folder structure"""
    
    folder = structure.get(asset.category, asset.category)
    filename = f"{asset.prompt[:30].replace(' ', '_')}_{asset.id[:8]}.png"
    
    return f"{folder}/{filename}"

def _generate_engine_metadata(assets: List[Asset], engine: EngineType) -> dict:
    """Generate engine-specific metadata"""
    
    return {
        "engine": engine.value,
        "export_date": datetime.utcnow().isoformat(),
        "assets": [
            {
                "id": asset.id,
                "name": asset.prompt[:30],
                "category": asset.category,
                "style": asset.style,
                "dimensions": asset.dimensions,
                "file_size": asset.file_size,
                "original_prompt": asset.prompt
            }
            for asset in assets
        ],
        "import_instructions": _get_engine_import_instructions(engine)
    }

def _get_engine_import_instructions(engine: EngineType) -> dict:
    """Get import instructions for each engine"""
    
    instructions = {
        EngineType.UNITY: {
            "steps": [
                "Extract ZIP to your Unity project folder",
                "Unity will automatically detect and import the assets",
                "Configure import settings in the Inspector if needed",
                "Assets are ready to drag into your scenes"
            ],
            "notes": "Texture import settings are optimized for 2D sprites"
        },
        EngineType.UNREAL: {
            "steps": [
                "Extract ZIP to your Unreal project folder",
                "Open Content Browser in Unreal Editor",
                "Right-click and select 'Import to...'",
                "Select the extracted assets folder",
                "Configure material settings if needed"
            ],
            "notes": "Assets are optimized for Unreal's material system"
        },
        EngineType.GODOT: {
            "steps": [
                "Extract ZIP to your Godot project folder",
                "Godot will automatically detect new assets",
                "Check import settings in the FileSystem dock",
                "Assets are ready to use in scenes"
            ],
            "notes": "Import files are included for optimal settings"
        }
    }
    
    return instructions.get(engine, {"steps": ["Extract and use as needed"], "notes": "Generic format"})

def _generate_unity_meta_file(asset: Asset) -> str:
    """Generate Unity .meta file for an asset"""
    
    return f"""fileFormatVersion: 2
guid: {asset.id.replace('-', '')}
TextureImporter:
  internalIDToNameTable: []
  externalObjects: {{}}
  serializedVersion: 12
  mipmaps:
    mipMapMode: 0
    enableMipMap: 0
    sRGBTexture: 1
    linearTexture: 0
  textureFormat: 1
  maxTextureSize: 2048
  textureSettings:
    filterMode: 0
    aniso: 1
    mipBias: 0
    wrapU: 1
    wrapV: 1
    wrapW: 1
  nPOTScale: 0
  lightmap: 0
  userData: "Generated by AI Graphical Asset Generator"
  assetBundleName: 
  assetBundleVariant: 
"""

def _generate_unity_import_guide() -> str:
    return """Unity Import Guide
==================

Your AI-generated assets have been exported with Unity-optimized settings.

Import Instructions:
1. Copy the Assets folder to your Unity project
2. Unity will automatically import the textures
3. Check the Inspector to verify import settings
4. Sprites are set to 'Sprite (2D and UI)' mode
5. Filter Mode is set to 'Point' for pixel art styles

Recommended Usage:
- Characters: Use as sprites for 2D games or UI elements
- Environments: Set as backgrounds or tile for level design
- Props: Perfect for inventory items and interactive objects
- Textures: Apply to materials or use for UI backgrounds
- UI: Ready-to-use interface elements
- VFX: Use with particle systems or as animated sprites

For questions, visit: https://github.com/Affanalikhan/genart-palette-play
"""

def _generate_unreal_import_guide() -> str:
    return """Unreal Engine Import Guide
=========================

Your AI-generated assets are ready for Unreal Engine.

Import Instructions:
1. Copy the Content folder to your Unreal project
2. Open the Content Browser
3. Assets will appear automatically, or use Import button
4. Double-click textures to adjust compression settings
5. Create materials as needed for 3D objects

Recommended Settings:
- Characters: Use as texture for materials or UI
- Environments: Perfect for landscape texturing or backgrounds  
- Props: Apply to static mesh materials
- Textures: Set compression to UserInterface2D for UI elements
- UI: Import as textures for UMG widgets
- VFX: Use with particle systems or as flipbook textures

For questions, visit: https://github.com/Affanalikhan/genart-palette-play
"""

def _generate_godot_import_file(asset: Asset) -> str:
    """Generate Godot .import file for an asset"""
    
    return f"""[remap]

importer="texture"
type="CompressedTexture2D"
uid="uid://{asset.id.replace('-', '')}"
path="res://.godot/imported/{asset.id[:8]}.png"
group_file=""

[deps]

source_file="res://assets/{asset.category}/{asset.prompt[:30].replace(' ', '_')}_{asset.id[:8]}.png"
dest_files=["res://.godot/imported/{asset.id[:8]}.png"]

[params]

compress/mode=0
compress/high_quality=false
compress/lossy_quality=0.7
compress/hdr_compression=1
compress/normal_map=0
compress/channel_pack=0
mipmaps/generate=false
mipmaps/limit=-1
roughness/mode=0
roughness/src_normal=""
process/fix_alpha_border=true
process/premult_alpha=false
process/normal_map_invert_y=false
process/hdr_as_srgb=false
process/hdr_clamp_exposure=false
process/size_limit=0
detect_3d/compress_to=1
"""

def _generate_godot_project_settings() -> str:
    return """; Engine configuration file.
; It's best edited using the editor UI and not directly,
; since the parameters that go here are not all obvious.
;
; Format:
;   [section] ; section goes between []
;   param=value ; assign values to parameters

config_version=5

[application]

config/name="GenArt Assets Project"
config/description="AI Generated Graphical Assets"

[rendering]

textures/canvas_textures/default_texture_filter=0
"""

def _generate_download_readme() -> str:
    return """AI Graphical Asset Generator - Asset Export
===========================================

Thank you for using the AI Graphical Asset Generator!

This archive contains all your generated assets organized by category and style.

Folder Structure:
- characters/: Player characters, NPCs, enemies
- environments/: Backgrounds, landscapes, scenes  
- props/: Items, weapons, objects
- textures/: Surface materials, patterns
- ui/: Interface elements, buttons, panels
- vfx/: Visual effects, particles

File Formats:
- All assets are in PNG format with transparency support
- Optimized for game engines (Unity, Unreal, Godot)
- Multiple resolutions available

Usage Rights:
- You own all generated assets
- Use commercially in your projects
- No attribution required (but appreciated!)

Engine Integration:
- Unity: Import directly into Assets folder
- Unreal: Use Content Browser to import
- Godot: Place in res://assets/ directory

Support:
- GitHub: https://github.com/Affanalikhan/genart-palette-play
- Issues: Report bugs via GitHub Issues

Generated on: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC

Happy game development! 🎮✨
"""
