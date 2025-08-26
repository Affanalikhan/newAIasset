from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from pathlib import Path
from datetime import datetime
import io
import zipfile
import random
import string
import os
import requests
import base64
import time
import json
import shutil
import csv
import mimetypes

# Try to import Stable Diffusion
try:
    from diffusers import StableDiffusionPipeline
    from diffusers import DPMSolverMultistepScheduler
    import torch
    STABLE_DIFFUSION_AVAILABLE = True
    print("✅ Stable Diffusion loaded successfully")
except ImportError as e:
    STABLE_DIFFUSION_AVAILABLE = False
    print(f"❌ Stable Diffusion not available: {e}")

# Try to import Google AI SDK as fallback
try:
    import google.generativeai as genai
    GOOGLE_AI_AVAILABLE = True
    genai.configure(api_key=os.environ.get("GOOGLE_API_KEY", ""))
    print("✅ Google AI SDK loaded successfully")
except ImportError as e:
    GOOGLE_AI_AVAILABLE = False
    print(f"❌ Google AI SDK not available: {e}")

try:
    from PIL import Image, ImageDraw
    PIL_AVAILABLE = True
except Exception:
    PIL_AVAILABLE = False

# External providers
# AIMLAPI (OpenAI-compatible Images API)
AIML_API_KEY = os.environ.get("AIML_API_KEY")
AIML_API_BASE = os.environ.get("AIML_API_BASE", "https://api.aimlapi.com")
AIML_IMAGES_ENDPOINT = f"{AIML_API_BASE}/v1/images/generations"
AIML_DEFAULT_MODEL = os.environ.get("AIML_MODEL", "sdxl")

# Stability AI
STABILITY_API_KEY = os.environ.get("STABILITY_API_KEY")
STABILITY_ENGINE = os.environ.get("STABILITY_ENGINE", "stable-diffusion-v1-5")
STABILITY_API_URL = f"https://api.stability.ai/v1/generation/{STABILITY_ENGINE}/text-to-image"

# Global Stable Diffusion pipeline
sd_pipeline = None

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent
STATIC_DIR = BACKEND_DIR / "static"
GENERATED_DIR = STATIC_DIR / "generated"
DATASETS_DIR = STATIC_DIR / "datasets"

GENERATED_DIR.mkdir(parents=True, exist_ok=True)
DATASETS_DIR.mkdir(parents=True, exist_ok=True)


def _initialize_stable_diffusion():
    """Initialize Stable Diffusion pipeline"""
    global sd_pipeline
    
    if not STABLE_DIFFUSION_AVAILABLE:
        return False
    
    try:
        print("🚀 Initializing Stable Diffusion...")
        model_id = "runwayml/stable-diffusion-v1-5"
        sd_pipeline = StableDiffusionPipeline.from_pretrained(
            model_id,
            torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
            safety_checker=None,
            requires_safety_checker=False
        )
        sd_pipeline.scheduler = DPMSolverMultistepScheduler.from_config(sd_pipeline.scheduler.config)
        if torch.cuda.is_available():
            sd_pipeline = sd_pipeline.to("cuda")
            print("✅ Using CUDA for faster generation")
        else:
            print("⚠️ CUDA not available, using CPU")
        sd_pipeline.enable_attention_slicing()
        print("✅ Stable Diffusion initialized successfully")
        return True
    except Exception as e:
        print(f"❌ Failed to initialize Stable Diffusion: {e}")
        return False


def _random_suffix(length: int = 8) -> str:
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=length))


def _safe_filename(prefix: str = "asset", ext: str = ".png") -> str:
    timestamp = datetime.utcnow().strftime("%Y%m%dT%H%M%S")
    return f"{prefix}_{timestamp}_{_random_suffix()}{ext}"


def _generate_with_stability(prompt: str, width: int, height: int) -> bytes:
    """Generate image using Stability AI REST API (text-to-image)."""
    if not STABILITY_API_KEY:
        raise Exception("STABILITY_API_KEY not set")
    try:
        headers = {
            "Authorization": f"Bearer {STABILITY_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        payload = {
            "text_prompts": [{"text": prompt}],
            "cfg_scale": 7,
            "height": int(height),
            "width": int(width),
            "samples": 1,
            "steps": 30,
        }
        print(f"🌐 Calling Stability AI: engine={STABILITY_ENGINE} size={width}x{height}")
        r = requests.post(STABILITY_API_URL, headers=headers, json=payload, timeout=180)
        if r.status_code != 200:
            raise Exception(f"HTTP {r.status_code}: {r.text[:200]}")
        resp = r.json()
        artifacts = resp.get("artifacts") or []
        if not artifacts:
            raise Exception("No artifacts in response")
        b64 = artifacts[0].get("base64") or artifacts[0].get("b64")
        if not b64:
            raise Exception("Missing base64 field in artifact")
        return base64.b64decode(b64)
    except Exception as e:
        print(f"❌ Stability AI failed: {e}")
        raise


def _generate_with_aimlapi(prompt: str, width: int, height: int) -> bytes:
    """Generate image using AIMLAPI (OpenAI-compatible images endpoint)."""
    if not AIML_API_KEY:
        raise Exception("AIML_API_KEY not set")
    try:
        size = f"{width}x{height}"
        payload = {
            "model": AIML_DEFAULT_MODEL,
            "prompt": prompt,
            "size": size,
            "response_format": "b64_json"
        }
        headers = {
            "Authorization": f"Bearer {AIML_API_KEY}",
            "Content-Type": "application/json"
        }
        print(f"🌐 Calling AIMLAPI at {AIML_IMAGES_ENDPOINT} with model {AIML_DEFAULT_MODEL}...")
        resp = requests.post(AIML_IMAGES_ENDPOINT, headers=headers, json=payload, timeout=180)
        if resp.status_code != 200:
            raise Exception(f"HTTP {resp.status_code}: {resp.text[:200]}")
        data = resp.json()
        images = data.get("data") or data.get("images") or []
        if not images:
            raise Exception("No image data in response")
        b64 = images[0].get("b64_json") or images[0].get("b64")
        if not b64:
            raise Exception("Missing b64_json in image data")
        return base64.b64decode(b64)
    except Exception as e:
        print(f"❌ AIMLAPI failed: {e}")
        raise


def _generate_with_stable_diffusion(prompt: str, width: int, height: int) -> bytes:
    """Generate image using local Stable Diffusion (diffusers)."""
    global sd_pipeline
    try:
        if sd_pipeline is None:
            if not _initialize_stable_diffusion():
                raise Exception("Stable Diffusion not available")
        print(f"🎨 Generating with Stable Diffusion: {prompt}")
        enhanced_prompt = f"high quality, detailed, {prompt}, game asset, professional, sharp focus, 8k resolution"
        negative_prompt = "blurry, low quality, distorted, deformed, ugly, bad anatomy, watermark, signature"
        with torch.no_grad():
            image = sd_pipeline(
                prompt=enhanced_prompt,
                negative_prompt=negative_prompt,
                width=width,
                height=height,
                num_inference_steps=20,
                guidance_scale=7.5,
                num_images_per_prompt=1
            ).images[0]
        img_byte_arr = io.BytesIO()
        image.save(img_byte_arr, format='PNG')
        return img_byte_arr.getvalue()
    except Exception as e:
        print(f"❌ Local Stable Diffusion failed: {e}")
        raise


def _generate_with_google_ai_sdk(prompt: str, width: int, height: int) -> bytes:
    try:
        if not GOOGLE_AI_AVAILABLE:
            raise Exception("Google AI SDK not available")
        model = genai.GenerativeModel('gemini-1.5-pro')
        enhanced_prompt = f"Create a detailed, high-quality image of: {prompt}"
        response = model.generate_content(enhanced_prompt)
        if hasattr(response, 'parts'):
            for part in response.parts:
                if hasattr(part, 'inline_data') and part.inline_data.mime_type == 'image/png':
                    return part.inline_data.data
        raise Exception("No image data in response")
    except Exception as e:
        print(f"❌ Google AI SDK failed: {e}")
        raise


def _create_fallback_image(prompt: str, width: int, height: int) -> bytes:
    if not PIL_AVAILABLE:
        return b"\x89PNG\r\n\x1a\n"
    background_color = (24, 24, 28)
    accent_color = (99, 102, 241)
    text_color = (230, 230, 235)
    image = Image.new("RGB", (width, height), color=background_color)
    draw = ImageDraw.Draw(image)
    margin = max(8, width // 64)
    draw.rectangle([(margin, margin), (width - margin, height - margin)], outline=accent_color, width=max(2, width // 256))
    for i in range(0, width, 32):
        for j in range(0, height, 32):
            if (i + j) % 64 == 0:
                draw.rectangle([(i, j), (i + 16, j + 16)], fill=accent_color)
    center_x, center_y = width // 2, height // 2
    radius = min(width, height) // 8
    draw.ellipse([(center_x - radius, center_y - radius), (center_x + radius, center_y + radius)], outline=text_color, width=2)
    img_byte_arr = io.BytesIO()
    image.save(img_byte_arr, format='PNG')
    return img_byte_arr.getvalue()


def _generate_ai_asset(prompt: str, width: int, height: int, dest_path: Path) -> None:
    """Try Stability → AIMLAPI → local SD → Google → placeholder."""
    try:
        print(f"🚀 Starting AI generation for: {prompt}")
        # 1) Stability
        if STABILITY_API_KEY:
            try:
                img = _generate_with_stability(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ Generated asset with Stability AI: {dest_path}")
                return
            except Exception as e:
                print(f"⚠️ Stability AI failed: {e}")
        # 2) AIMLAPI
        if AIML_API_KEY:
            try:
                img = _generate_with_aimlapi(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ Generated asset with AIMLAPI: {dest_path}")
                return
            except Exception as e:
                print(f"⚠️ AIMLAPI failed: {e}")
        # 3) Local SD
        try:
            img = _generate_with_stable_diffusion(prompt, width, height)
            dest_path.write_bytes(img)
            print(f"✅ Generated asset with local SD: {dest_path}")
            return
        except Exception as e:
            print(f"⚠️ Local SD failed: {e}")
        # 4) Google SDK
        try:
            img = _generate_with_google_ai_sdk(prompt, width, height)
            dest_path.write_bytes(img)
            print(f"✅ Generated asset with Google SDK: {dest_path}")
            return
        except Exception as e:
            print(f"⚠️ Google SDK failed: {e}")
        # Fallback
        dest_path.write_bytes(_create_fallback_image(prompt, width, height))
        print(f"📝 Created fallback image: {dest_path}")
    except Exception as e:
        print(f"❌ All generation methods failed: {e}")
        dest_path.write_bytes(_create_fallback_image(prompt, width, height))


class ImageGenRequest(BaseModel):
    prompt: str = Field(..., description="Text prompt for the asset")
    width: int = Field(ge=64, le=2048, default=512)
    height: int = Field(ge=64, le=2048, default=512)
    model: Optional[str] = Field(default="auto")
    target_path: Optional[str] = Field(default=None, description="Optional relative path hint from frontend")


class DatasetInfo(BaseModel):
    name: str
    files: List[str]
    download_url: str


class GeneratedAssetInfo(BaseModel):
    file: str
    filename: str


ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}


app = FastAPI(title="GenArt Palette Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.post("/api/imagegen")
def imagegen(req: ImageGenRequest) -> Dict[str, Any]:
    try:
        filename = _safe_filename()
        dest = GENERATED_DIR / filename
        _generate_ai_asset(req.prompt, req.width, req.height, dest)
        return {"imageUrl": f"/static/generated/{filename}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")


@app.post("/api/generate-asset")
def generate_asset(req: ImageGenRequest) -> Dict[str, Any]:
    return imagegen(req)


def _ensure_sample_datasets() -> None:
    if any(DATASETS_DIR.iterdir()):
        return
    categories = ["characters", "environments", "props", "textures", "ui", "vfx"]
    for cat in categories:
        cat_dir = DATASETS_DIR / cat
        cat_dir.mkdir(parents=True, exist_ok=True)
        for i in range(1, 4):
            img_path = cat_dir / f"{cat}_{i}.png"
            _generate_ai_asset(f"{cat} sample {i}", 512, 512, img_path)


@app.post("/api/datasets/populate")
def populate_datasets() -> Dict[str, Any]:
    """Force-populate demo datasets with a few placeholder/generated images per category."""
    categories = ["characters", "environments", "props", "textures", "ui", "vfx"]
    created: Dict[str, int] = {}
    for cat in categories:
        cat_dir = DATASETS_DIR / cat
        cat_dir.mkdir(parents=True, exist_ok=True)
        count = 0
        for i in range(1, 4):
            img_path = cat_dir / f"{cat}_{i}.png"
            if not img_path.exists():
                _generate_ai_asset(f"{cat} sample {i}", 512, 512, img_path)
                count += 1
        created[cat] = count
    return {"created": created}


@app.get("/api/datasets", response_model=List[DatasetInfo])
def list_datasets() -> List[DatasetInfo]:
    _ensure_sample_datasets()
    datasets: List[DatasetInfo] = []
    for sub in sorted(DATASETS_DIR.iterdir()):
        if not sub.is_dir():
            continue
        # Include files recursively and only images
        files: List[str] = []
        for p in sub.rglob("*"):
            if p.is_file() and p.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS:
                files.append(f"/static/datasets/{sub.name}/{p.relative_to(sub).as_posix()}")
        files.sort()
        datasets.append(
            DatasetInfo(
                name=sub.name,
                files=files,
                download_url=f"/api/datasets/{sub.name}/download",
            )
        )
    return datasets


@app.get("/api/assets", response_model=List[GeneratedAssetInfo])
def list_generated_assets() -> List[GeneratedAssetInfo]:
    """List all files currently under static/generated to expose them to the UI."""
    assets: List[GeneratedAssetInfo] = []
    if GENERATED_DIR.exists():
        for p in sorted(GENERATED_DIR.iterdir()):
            if p.is_file():
                url = f"/static/generated/{p.name}"
                assets.append(GeneratedAssetInfo(file=url, filename=p.name))
    return assets


@app.get("/api/datasets/all-files")
def list_all_dataset_files(offset: int = 0, limit: int = 100) -> Dict[str, Any]:
    """Return a flat list of dataset image URLs with simple pagination.
    Query params: offset (default 0), limit (default 100).
    Response: { total: int, items: [str] }
    """
    urls: List[str] = []
    if DATASETS_DIR.exists():
        for p in DATASETS_DIR.rglob("*"):
            if p.is_file() and p.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS:
                urls.append(f"/static/datasets/{p.relative_to(DATASETS_DIR).as_posix()}")
    urls.sort()
    total = len(urls)
    start = max(0, int(offset))
    end = start + max(0, int(limit))
    items = urls[start:end]
    return {"total": total, "items": items, "offset": start, "limit": max(0, int(limit))}


@app.post("/api/datasets/extract")
def extract_dataset_archives(remove_archives: bool = False) -> Dict[str, Any]:
    """Extract all .zip archives found under datasets into their containing folders.
    If remove_archives is True, delete the .zip files after successful extraction.
    """
    import zipfile
    extracted: Dict[str, int] = {}
    if not DATASETS_DIR.exists():
        return {"extracted": extracted}
    for z in DATASETS_DIR.rglob("*.zip"):
        count = 0
        try:
            with zipfile.ZipFile(z, 'r') as zf:
                zf.extractall(z.parent)
                count = len([n for n in zf.namelist() if n.lower().split('.')[-1] in {e[1:] for e in ALLOWED_IMAGE_EXTENSIONS}])
            if remove_archives:
                try:
                    z.unlink()
                except Exception:
                    pass
        except Exception as e:
            print(f"Failed to extract {z}: {e}")
            continue
        extracted[str(z)] = count
    return {"extracted": extracted}


@app.get("/api/datasets/{name}/download")
def download_dataset(name: str):
    target = DATASETS_DIR / name
    if not target.exists() or not target.is_dir():
        raise HTTPException(status_code=404, detail="Dataset not found")
    memfile = io.BytesIO()
    with zipfile.ZipFile(memfile, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in target.rglob("*"):
            if file_path.is_file():
                zf.write(file_path, arcname=file_path.relative_to(DATASETS_DIR))
    memfile.seek(0)
    zip_name = f"{name}.zip"
    headers = {"Content-Disposition": f"attachment; filename={zip_name}"}
    return FileResponse(memfile, media_type="application/zip", headers=headers)


@app.get("/api/downloads/all-assets")
def download_all_assets():
    """Download a ZIP containing all files under static/generated."""
    if not GENERATED_DIR.exists() or not any(GENERATED_DIR.rglob("*")):
        raise HTTPException(status_code=404, detail="No generated assets found")
    memfile = io.BytesIO()
    with zipfile.ZipFile(memfile, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in GENERATED_DIR.rglob("*"):
            if file_path.is_file():
                zf.write(file_path, arcname=file_path.relative_to(GENERATED_DIR))
    memfile.seek(0)
    zip_name = "all_assets.zip"
    headers = {"Content-Disposition": f"attachment; filename={zip_name}"}
    return FileResponse(memfile, media_type="application/zip", headers=headers)


@app.get("/api/engines")
def engines() -> Dict[str, Any]:
    return {
        "engines": [
            {"name": "Unity", "formats": ["png", "jpg", "tga"], "notes": "Drag-and-drop into project Assets."},
            {"name": "Unreal", "formats": ["png", "jpg", "tga"], "notes": "Import via Content Browser."},
            {"name": "Godot", "formats": ["png", "jpg"], "notes": "Place under res:// and load in scenes."},
        ]
    }


@app.get("/api/github-url")
def github_url() -> Dict[str, str]:
    # Resolve preferred GitHub repository URL from environment, fallback to original repo
    url = os.environ.get("GITHUB_REPO_URL", "https://github.com/Affanalikhan/genart-palette-play")
    return {"url": url}


@app.get("/api/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


# Removed: import endpoints (HF/CSV) per user request


# End removed


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


