# -*- coding: utf-8 -*-
import sys
import io

# Fix Windows console encoding for emoji support
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from pathlib import Path
from datetime import datetime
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

# Load environment variables from .env file
from dotenv import load_dotenv
load_dotenv()

# No cloud storage imports - using local file serving only

# Lazy import for Stable Diffusion - only load when needed
STABLE_DIFFUSION_AVAILABLE = False
try:
    import importlib.util
    # Check if packages are available without importing them
    if (importlib.util.find_spec("torch") is not None and 
        importlib.util.find_spec("diffusers") is not None):
        STABLE_DIFFUSION_AVAILABLE = True
        print("✅ Stable Diffusion dependencies available (will load on first use)")
    else:
        print("❌ Stable Diffusion dependencies not installed")
except Exception as e:
    print(f"❌ Error checking Stable Diffusion availability: {e}")

# Try to import Google AI SDK for Imagen
try:
    import google.generativeai as genai
    GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY")
    if GOOGLE_API_KEY:
        genai.configure(api_key=GOOGLE_API_KEY)
        GOOGLE_AI_AVAILABLE = True
        print("✅ Google Gemini 2.5 Flash Image loaded successfully")
    else:
        GOOGLE_AI_AVAILABLE = False
        print("⚠️  Google AI SDK available but API key not set")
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

# OpenRouter (Unified API for multiple models including Gemini)
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY")
OPENROUTER_API_BASE = "https://openrouter.ai/api/v1"
OPENROUTER_GEMINI_MODEL = "google/gemini-2.5-flash-image-preview"

# Stability AI
STABILITY_API_KEY = os.environ.get("STABILITY_API_KEY")
STABILITY_ENGINE = os.environ.get("STABILITY_ENGINE", "sd3")
# Use SD3 endpoint for Stable Diffusion 3
if STABILITY_ENGINE == "sd3":
    STABILITY_API_URL = "https://api.stability.ai/v2beta/stable-image/generate/sd3"
else:
    STABILITY_API_URL = f"https://api.stability.ai/v1/generation/{STABILITY_ENGINE}/text-to-image"

# OpenAI (DALL-E 3)
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY")
OPENAI_API_URL = "https://api.openai.com/v1/images/generations"

# Global Stable Diffusion pipeline
sd_pipeline = None

# Local storage only - no cloud storage
USE_CLOUD_STORAGE = False

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent
STATIC_DIR = BACKEND_DIR / "static"
GENERATED_DIR = STATIC_DIR / "generated"
DATASETS_DIR = STATIC_DIR / "datasets"
# Data folder for 2000 assets
DATA_DIR = ROOT_DIR / "data"

GENERATED_DIR.mkdir(parents=True, exist_ok=True)
DATASETS_DIR.mkdir(parents=True, exist_ok=True)

print(f"💾 Storage mode: LOCAL FILE SERVING")
print(f"🔑 API Keys Status:")
print(f"  - Stability AI (SD3): {'✅ Configured' if STABILITY_API_KEY else '❌ Not set'}")
print(f"  - OpenAI (DALL-E 3): {'✅ Configured' if OPENAI_API_KEY else '❌ Not set'}")
print(f"  - OpenRouter (Gemini): {'✅ Configured' if OPENROUTER_API_KEY else '❌ Not set'}")
print(f"  - AIMLAPI: {'✅ Configured' if AIML_API_KEY else '❌ Not set'}")
print(f"  - Google Gemini Direct: {'✅ Configured' if GOOGLE_AI_AVAILABLE else '❌ Not set'}")
print(f"  - Local SD: {'✅ Available' if STABLE_DIFFUSION_AVAILABLE else '❌ Not available'}\n")


def _initialize_stable_diffusion():
    """Initialize Stable Diffusion pipeline (lazy loading)"""
    global sd_pipeline
    
    if not STABLE_DIFFUSION_AVAILABLE:
        return False
    
    try:
        print("🚀 Initializing Stable Diffusion (first-time load, may take a moment)...")
        # Import heavy dependencies only when needed
        from diffusers import StableDiffusionPipeline, DPMSolverMultistepScheduler
        import torch
        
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
    """Generate image using Stability AI REST API (SD3 or legacy)."""
    if not STABILITY_API_KEY:
        raise Exception("STABILITY_API_KEY not set")
    try:
        if STABILITY_ENGINE == "sd3":
            # Use SD3 API (multipart/form-data)
            print(f"🌐 Calling Stability AI SD3: size={width}x{height}")
            headers = {
                "Authorization": f"Bearer {STABILITY_API_KEY}",
                "Accept": "image/*"
            }
            
            # SD3 uses form data
            data = {
                "prompt": prompt,
                "output_format": "png",
                "mode": "text-to-image"
            }
            
            # Add aspect ratio or dimensions
            # SD3 supports specific aspect ratios
            aspect_ratio = f"{width}:{height}"
            if aspect_ratio in ["1:1", "16:9", "21:9", "2:3", "3:2", "4:5", "5:4", "9:16", "9:21"]:
                data["aspect_ratio"] = aspect_ratio
            else:
                # Use closest standard ratio
                if width == height:
                    data["aspect_ratio"] = "1:1"
                elif width > height:
                    data["aspect_ratio"] = "16:9"
                else:
                    data["aspect_ratio"] = "9:16"
            
            r = requests.post(STABILITY_API_URL, headers=headers, files={"none": ''}, data=data, timeout=180)
            
            if r.status_code != 200:
                raise Exception(f"HTTP {r.status_code}: {r.text[:500]}")
            
            # SD3 returns image directly
            return r.content
        else:
            # Legacy API (v1)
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
        # Lazy load torch only when needed
        import torch
        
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


def _generate_with_openrouter(prompt: str, width: int, height: int) -> bytes:
    """Generate image using OpenRouter API with Gemini 2.5 Flash Image model."""
    if not OPENROUTER_API_KEY:
        raise Exception("OPENROUTER_API_KEY not set")
    
    try:
        url = f"{OPENROUTER_API_BASE}/chat/completions"
        
        headers = {
            "Authorization": f"Bearer {OPENROUTER_API_KEY}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://genart-palette-play.lovable.app",
            "X-Title": "GenArt Palette Play"
        }
        
        # OpenRouter uses OpenAI-compatible format
        payload = {
            "model": OPENROUTER_GEMINI_MODEL,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }
        
        print(f"🌐 Calling OpenRouter with Gemini 2.5 Flash Image...")
        response = requests.post(url, headers=headers, json=payload, timeout=180)
        
        if response.status_code != 200:
            raise Exception(f"HTTP {response.status_code}: {response.text[:500]}")
        
        data = response.json()
        
        # Extract image from response
        # OpenRouter returns images in the message content
        if "choices" in data and len(data["choices"]) > 0:
            choice = data["choices"][0]
            if "message" in choice and "content" in choice["message"]:
                content = choice["message"]["content"]
                
                # Check if content contains base64 image data
                # Format might be: data:image/png;base64,<data> or just base64 string
                if isinstance(content, str):
                    if "data:image" in content:
                        # Extract base64 from data URL
                        base64_data = content.split("base64,")[1] if "base64," in content else content
                        return base64.b64decode(base64_data)
                    else:
                        # Try direct base64 decode
                        return base64.b64decode(content)
        
        raise Exception(f"No image data in response. Response: {str(data)[:200]}")
        
    except Exception as e:
        print(f"❌ OpenRouter failed: {e}")
        raise


def _generate_with_google_ai_sdk(prompt: str, width: int, height: int) -> bytes:
    """Generate image using Google's Gemini 2.5 Flash Image model via REST API."""
    if not GOOGLE_API_KEY:
        raise Exception("GOOGLE_API_KEY not set")
    
    try:
        # Use Gemini 2.5 Flash Image model
        url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent"
        
        headers = {
            "x-goog-api-key": GOOGLE_API_KEY,
            "Content-Type": "application/json",
        }
        
        # Determine aspect ratio based on dimensions
        if width == height:
            aspect_ratio = "1:1"
        elif width > height:
            aspect_ratio = "16:9"
        else:
            aspect_ratio = "9:16"
        
        # Gemini API payload
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": prompt
                        }
                    ]
                }
            ],
            "generationConfig": {
                "responseModalities": ["Image"],
                "imageConfig": {
                    "aspectRatio": aspect_ratio
                }
            }
        }
        
        print(f"🌐 Calling Google Gemini Image API (aspect ratio: {aspect_ratio})...")
        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=180
        )
        
        if response.status_code != 200:
            raise Exception(f"HTTP {response.status_code}: {response.text[:500]}")
        
        data = response.json()
        
        # Extract image from response
        # Response format: candidates[0].content.parts[0].inlineData.data
        if "candidates" in data and len(data["candidates"]) > 0:
            candidate = data["candidates"][0]
            if "content" in candidate and "parts" in candidate["content"]:
                for part in candidate["content"]["parts"]:
                    if "inlineData" in part and "data" in part["inlineData"]:
                        # The data is base64 encoded
                        return base64.b64decode(part["inlineData"]["data"])
        
        raise Exception(f"No image data in response. Response: {str(data)[:200]}")
        
    except Exception as e:
        print(f"❌ Google Gemini Image failed: {e}")
        raise


def _generate_with_dalle3(prompt: str, width: int, height: int) -> bytes:
    """Generate image using OpenAI DALL-E 3."""
    if not OPENAI_API_KEY:
        raise Exception("OPENAI_API_KEY not set")
    
    try:
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        # DALL-E 3 only supports specific sizes: 1024x1024, 1024x1792, 1792x1024
        # Map requested dimensions to supported sizes
        if width == height:
            size = "1024x1024"
        elif width > height:
            size = "1792x1024"
        else:
            size = "1024x1792"
        
        payload = {
            "model": "dall-e-3",
            "prompt": prompt,
            "n": 1,
            "size": size,
            "quality": "standard",
            "response_format": "b64_json"
        }
        
        print(f"🌐 Calling OpenAI DALL-E 3 (size: {size})...")
        response = requests.post(OPENAI_API_URL, headers=headers, json=payload, timeout=180)
        
        if response.status_code != 200:
            raise Exception(f"HTTP {response.status_code}: {response.text[:500]}")
        
        data = response.json()
        
        # Extract base64 image from response
        if "data" in data and len(data["data"]) > 0:
            b64_data = data["data"][0].get("b64_json")
            if b64_data:
                return base64.b64decode(b64_data)
        
        raise Exception(f"No image data in response. Response: {str(data)[:200]}")
        
    except Exception as e:
        print(f"❌ DALL-E 3 failed: {e}")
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


def _generate_ai_asset(prompt: str, width: int, height: int, dest_path: Path, model: str = "auto") -> None:
    """Generate AI asset with specified model or auto-select best available."""
    errors = []
    
    try:
        print(f"\n🚀 Starting AI generation for: '{prompt}' ({width}x{height})")
        print(f"📍 Destination: {dest_path}")
        print(f"🎯 Model preference: {model}")
        
        # If specific model requested, try that first
        if model == "sd3" and STABILITY_API_KEY:
            try:
                print(f"🔄 Using Stable Diffusion V3...")
                img = _generate_with_stability(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Stable Diffusion V3")
                return
            except Exception as e:
                error_msg = f"Stable Diffusion V3 failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
                
        elif model == "dalle3" and OPENAI_API_KEY:
            try:
                print(f"🔄 Using DALL-E 3...")
                img = _generate_with_dalle3(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with DALL-E 3")
                return
            except Exception as e:
                error_msg = f"DALL-E 3 failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
                
        elif model == "gemini" and GOOGLE_AI_AVAILABLE:
            try:
                print(f"🔄 Using Google Gemini 2.5 Flash...")
                img = _generate_with_google_ai_sdk(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Google Gemini")
                return
            except Exception as e:
                error_msg = f"Google Gemini failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
                
        elif model == "openrouter" and OPENROUTER_API_KEY:
            try:
                print(f"🔄 Using OpenRouter (Gemini)...")
                img = _generate_with_openrouter(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with OpenRouter")
                return
            except Exception as e:
                error_msg = f"OpenRouter failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
                
        elif model == "aimlapi" and AIML_API_KEY:
            try:
                print(f"🔄 Using AIMLAPI (Flux)...")
                img = _generate_with_aimlapi(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with AIMLAPI")
                return
            except Exception as e:
                error_msg = f"AIMLAPI failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
                
        elif model == "local-sd" and STABLE_DIFFUSION_AVAILABLE:
            try:
                print(f"🔄 Using Local Stable Diffusion...")
                img = _generate_with_stable_diffusion(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Local SD")
                return
            except Exception as e:
                error_msg = f"Local SD failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
        
        # Auto mode or fallback: try all available methods
        # 1) Stability AI SD3 (Recommended - Fast & High Quality)
        if STABILITY_API_KEY and model != "dalle3":
            try:
                print(f"🔄 Attempting Stability AI SD3...")
                img = _generate_with_stability(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Stability AI SD3")
                return
            except Exception as e:
                error_msg = f"Stability AI failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
        
        # 2) DALL-E 3 (High quality, creative)
        if OPENAI_API_KEY and model != "sd3":
            try:
                print(f"🔄 Attempting DALL-E 3...")
                img = _generate_with_dalle3(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with DALL-E 3")
                return
            except Exception as e:
                error_msg = f"DALL-E 3 failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
            
        # 3) OpenRouter with Gemini (Recommended alternative)
        if OPENROUTER_API_KEY:
            try:
                print(f"🔄 Attempting OpenRouter (Gemini 2.5 Flash Image)...")
                img = _generate_with_openrouter(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with OpenRouter")
                return
            except Exception as e:
                error_msg = f"OpenRouter failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
            
        # 4) Google Gemini Image Direct (Fast & High Quality)
        if GOOGLE_AI_AVAILABLE:
            try:
                print(f"🔄 Attempting Google Gemini Image...")
                img = _generate_with_google_ai_sdk(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Google Gemini Image")
                return
            except Exception as e:
                error_msg = f"Google Gemini Image failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
            
        # 5) Local Stable Diffusion (Slow, requires GPU)
        if STABLE_DIFFUSION_AVAILABLE:
            try:
                print(f"🔄 Attempting Local Stable Diffusion (this may take 30-60 seconds)...")
                img = _generate_with_stable_diffusion(prompt, width, height)
                dest_path.write_bytes(img)
                print(f"✅ SUCCESS! Generated with Local SD")
                return
            except Exception as e:
                error_msg = f"Local SD failed: {str(e)[:200]}"
                print(f"⚠️  {error_msg}")
                errors.append(error_msg)
            
        # All methods failed - create fallback
        print(f"\n❌ All AI generation methods failed!")
        print(f"📋 Errors encountered:")
        for i, err in enumerate(errors, 1):
            print(f"   {i}. {err}")
        print(f"\n📝 Creating fallback placeholder image...")
        dest_path.write_bytes(_create_fallback_image(prompt, width, height))
        print(f"✅ Fallback image created: {dest_path}")
        
    except Exception as e:
        print(f"❌ Critical error in generation: {e}")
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
# Mount data folder to serve 2000 assets
app.mount("/data", StaticFiles(directory=ROOT_DIR / "data"), name="data")


def _format_file_size(size_bytes: int) -> str:
    """Format file size in human-readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.1f} TB"


# Available Assets - 2000 random images from Pokemon and Archive2
_cached_available_assets = None
_cache_timestamp = None

def _load_available_assets():
    """Load 2000 random images from poke-images and archive2"""
    global _cached_available_assets, _cache_timestamp
    
    # Cache for 10 minutes
    if _cached_available_assets is not None and _cache_timestamp is not None:
        if (time.time() - _cache_timestamp) < 600:
            return _cached_available_assets
    
    print("📦 Loading available assets from poke-images and archive2...")
    all_assets = []
    
    # Load Pokemon images
    poke_dir = DATA_DIR / "poke-images"
    if poke_dir.exists():
        for img_file in poke_dir.rglob("*"):
            if img_file.is_file() and img_file.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS:
                all_assets.append({
                    "file": f"/data/poke-images/{img_file.relative_to(poke_dir).as_posix()}",
                    "filename": img_file.name,
                    "display_name": img_file.stem.replace("_", " ").replace("-", " ").title(),
                    "category": "Pokemon",
                    "size": _format_file_size(img_file.stat().st_size)
                })
    
    # Load Archive2 images
    archive2_dir = DATA_DIR / "archive2"
    if archive2_dir.exists():
        for img_file in archive2_dir.rglob("*"):
            if img_file.is_file() and img_file.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS:
                all_assets.append({
                    "file": f"/data/archive2/{img_file.relative_to(archive2_dir).as_posix()}",
                    "filename": img_file.name,
                    "display_name": img_file.stem.replace("_", " ").replace("-", " ").title(),
                    "category": "Archive",
                    "size": _format_file_size(img_file.stat().st_size)
                })
    
    # Shuffle and select 2000 random images
    random.shuffle(all_assets)
    selected_assets = all_assets[:2000]
    
    _cached_available_assets = selected_assets
    _cache_timestamp = time.time()
    print(f"✅ Loaded {len(selected_assets)} random assets")
    return selected_assets


@app.get("/api/available-assets")
def get_available_assets(page: int = 1, limit: int = 20, search: str = ""):
    """Get available assets with pagination and search"""
    try:
        assets = _load_available_assets()
        
        # Filter by search query
        if search:
            search_lower = search.lower()
            filtered_assets = [
                a for a in assets 
                if search_lower in a["display_name"].lower() or search_lower in a["filename"].lower()
            ]
        else:
            filtered_assets = assets
        
        # Calculate pagination
        total = len(filtered_assets)
        total_pages = (total + limit - 1) // limit  # Ceiling division
        start = (page - 1) * limit
        end = start + limit
        items = filtered_assets[start:end]
        
        return {
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
            "items": items
        }
    except Exception as e:
        print(f"❌ Error loading assets: {e}")
        import traceback
        traceback.print_exc()
        return {
            "total": 0,
            "page": page,
            "limit": limit,
            "total_pages": 0,
            "items": []
        }

@app.post("/api/imagegen")
def imagegen(req: ImageGenRequest) -> Dict[str, Any]:
    try:
        filename = _safe_filename()
        dest = GENERATED_DIR / filename
        _generate_ai_asset(req.prompt, req.width, req.height, dest, req.model or "auto")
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


@app.get("/api/generation-status")
def generation_status() -> Dict[str, Any]:
    """Check which AI generation methods are available"""
    return {
        "status": "ok",
        "methods": {
            "stability_ai_sd3": {
                "available": bool(STABILITY_API_KEY),
                "configured": bool(STABILITY_API_KEY),
                "engine": STABILITY_ENGINE if STABILITY_API_KEY else None,
                "name": "Stable Diffusion V3"
            },
            "dalle3": {
                "available": bool(OPENAI_API_KEY),
                "configured": bool(OPENAI_API_KEY),
                "model": "dall-e-3" if OPENAI_API_KEY else None,
                "name": "DALL-E 3"
            },
            "openrouter_gemini": {
                "available": bool(OPENROUTER_API_KEY),
                "configured": bool(OPENROUTER_API_KEY),
                "model": OPENROUTER_GEMINI_MODEL if OPENROUTER_API_KEY else None
            },
            "aimlapi": {
                "available": bool(AIML_API_KEY),
                "configured": bool(AIML_API_KEY),
                "model": AIML_DEFAULT_MODEL if AIML_API_KEY else None
            },
            "google_gemini_direct": {
                "available": GOOGLE_AI_AVAILABLE,
                "configured": GOOGLE_AI_AVAILABLE,
                "model": "gemini-2.5-flash-image" if GOOGLE_AI_AVAILABLE else None
            },
            "local_stable_diffusion": {
                "available": STABLE_DIFFUSION_AVAILABLE,
                "initialized": sd_pipeline is not None,
                "cuda_available": torch.cuda.is_available() if STABLE_DIFFUSION_AVAILABLE else False
            }
        },
        "recommendation": "Stable Diffusion V3" if STABILITY_API_KEY else ("DALL-E 3" if OPENAI_API_KEY else ("OpenRouter (Gemini)" if OPENROUTER_API_KEY else ("Google Gemini Direct" if GOOGLE_AI_AVAILABLE else "Local SD (slow)")))
    }


# Removed: import endpoints (HF/CSV) per user request


# End removed


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


