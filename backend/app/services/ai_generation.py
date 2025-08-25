import os
import time
import uuid
import asyncio
import aiofiles
import httpx
from pathlib import Path
from typing import Optional, Dict, Any, Tuple
from PIL import Image, ImageDraw, ImageFont
import base64
import io
from dotenv import load_dotenv

load_dotenv()

class AIGenerationService:
    def __init__(self):
        self.openai_api_key = os.getenv("OPENAI_API_KEY")
        self.stability_ai_key = os.getenv("STABILITY_AI_KEY")
        self.replicate_api_token = os.getenv("REPLICATE_API_TOKEN")
        self.storage_path = Path("storage/assets")
        self.storage_path.mkdir(parents=True, exist_ok=True)
    
    async def generate_asset(
        self, 
        prompt: str, 
        width: int = 512, 
        height: int = 512, 
        model: str = "flux.schnell",
        style: str = "pixel",
        category: str = "characters"
    ) -> Tuple[str, str, float]:
        """
        Generate an asset using AI and return the file path, URL, and generation time.
        Falls back to placeholder generation if AI services are unavailable.
        """
        start_time = time.time()
        
        # Create unique filename
        asset_id = str(uuid.uuid4())
        filename = f"{category}_{style}_{asset_id}.png"
        file_path = self.storage_path / filename
        
        try:
            # Try different AI services in order of preference
            image_data = None
            
            # Try OpenAI DALL-E first
            if self.openai_api_key and not image_data:
                image_data = await self._generate_with_openai(prompt, width, height)
            
            # Try Stability AI as fallback
            if self.stability_ai_key and not image_data:
                image_data = await self._generate_with_stability(prompt, width, height)
            
            # Try Replicate as second fallback
            if self.replicate_api_token and not image_data:
                image_data = await self._generate_with_replicate(prompt, width, height, model)
            
            # If all AI services fail, generate a high-quality placeholder
            if not image_data:
                await self._generate_placeholder(prompt, width, height, file_path, style, category)
            else:
                # Save the AI-generated image
                async with aiofiles.open(file_path, "wb") as f:
                    await f.write(image_data)
            
            generation_time = time.time() - start_time
            file_url = f"/static/assets/{filename}"
            
            return str(file_path), file_url, generation_time
            
        except Exception as e:
            print(f"Generation error: {e}")
            # Fallback to placeholder
            await self._generate_placeholder(prompt, width, height, file_path, style, category)
            generation_time = time.time() - start_time
            file_url = f"/static/assets/{filename}"
            return str(file_path), file_url, generation_time
    
    async def _generate_with_openai(self, prompt: str, width: int, height: int) -> Optional[bytes]:
        """Generate image using OpenAI DALL-E"""
        try:
            # Determine the best size for DALL-E
            if width >= 1024 or height >= 1024:
                size = "1024x1024"
            else:
                size = "512x512"
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://api.openai.com/v1/images/generations",
                    headers={
                        "Authorization": f"Bearer {self.openai_api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "dall-e-3",
                        "prompt": prompt,
                        "size": size,
                        "quality": "standard",
                        "response_format": "b64_json",
                        "n": 1
                    },
                    timeout=60.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    image_b64 = result["data"][0]["b64_json"]
                    image_data = base64.b64decode(image_b64)
                    
                    # Resize if needed
                    if size != f"{width}x{height}":
                        image = Image.open(io.BytesIO(image_data))
                        image = image.resize((width, height), Image.Resampling.LANCZOS)
                        output = io.BytesIO()
                        image.save(output, format="PNG")
                        image_data = output.getvalue()
                    
                    return image_data
                    
        except Exception as e:
            print(f"OpenAI generation failed: {e}")
            return None
    
    async def _generate_with_stability(self, prompt: str, width: int, height: int) -> Optional[bytes]:
        """Generate image using Stability AI"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://api.stability.ai/v1/generation/stable-diffusion-v1-6/text-to-image",
                    headers={
                        "Authorization": f"Bearer {self.stability_ai_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "text_prompts": [{"text": prompt}],
                        "cfg_scale": 7,
                        "height": height,
                        "width": width,
                        "samples": 1,
                        "steps": 30
                    },
                    timeout=60.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    image_b64 = result["artifacts"][0]["base64"]
                    return base64.b64decode(image_b64)
                    
        except Exception as e:
            print(f"Stability AI generation failed: {e}")
            return None
    
    async def _generate_with_replicate(self, prompt: str, width: int, height: int, model: str) -> Optional[bytes]:
        """Generate image using Replicate"""
        try:
            model_name = "black-forest-labs/flux-schnell" if model == "flux.schnell" else "black-forest-labs/flux-dev"
            
            async with httpx.AsyncClient() as client:
                # Create prediction
                prediction_response = await client.post(
                    "https://api.replicate.com/v1/predictions",
                    headers={
                        "Authorization": f"Token {self.replicate_api_token}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "version": "f2ab8a5569070ad7c749038ebd42397fc5a1c8d4d0e3244a3f7c9b3e2b7c2de",  # Flux Schnell
                        "input": {
                            "prompt": prompt,
                            "width": width,
                            "height": height,
                            "num_outputs": 1,
                            "guidance_scale": 3.5,
                            "num_inference_steps": 4 if model == "flux.schnell" else 28
                        }
                    },
                    timeout=30.0
                )
                
                if prediction_response.status_code == 201:
                    prediction = prediction_response.json()
                    prediction_id = prediction["id"]
                    
                    # Poll for completion
                    for _ in range(60):  # Wait up to 60 seconds
                        await asyncio.sleep(1)
                        
                        status_response = await client.get(
                            f"https://api.replicate.com/v1/predictions/{prediction_id}",
                            headers={"Authorization": f"Token {self.replicate_api_token}"}
                        )
                        
                        if status_response.status_code == 200:
                            status_data = status_response.json()
                            if status_data["status"] == "succeeded":
                                image_url = status_data["output"][0]
                                
                                # Download the image
                                image_response = await client.get(image_url)
                                if image_response.status_code == 200:
                                    return image_response.content
                            elif status_data["status"] == "failed":
                                break
                    
        except Exception as e:
            print(f"Replicate generation failed: {e}")
            return None
    
    async def _generate_placeholder(
        self, 
        prompt: str, 
        width: int, 
        height: int, 
        file_path: Path,
        style: str,
        category: str
    ):
        """Generate a high-quality placeholder image"""
        
        # Style-specific color schemes
        color_schemes = {
            "pixel": {"bg": (45, 45, 55), "accent": (100, 200, 255), "text": (255, 255, 255)},
            "realistic": {"bg": (25, 25, 30), "accent": (180, 140, 100), "text": (240, 240, 240)},
            "cartoon": {"bg": (255, 245, 230), "accent": (255, 100, 150), "text": (50, 50, 50)},
            "fantasy": {"bg": (30, 20, 50), "accent": (200, 150, 255), "text": (255, 255, 255)},
            "scifi": {"bg": (15, 25, 35), "accent": (0, 255, 200), "text": (255, 255, 255)},
            "lowpoly": {"bg": (40, 40, 45), "accent": (255, 180, 50), "text": (255, 255, 255)},
            "painterly": {"bg": (35, 30, 25), "accent": (200, 180, 120), "text": (255, 255, 255)},
            "minimalist": {"bg": (250, 250, 250), "accent": (100, 100, 100), "text": (50, 50, 50)}
        }
        
        colors = color_schemes.get(style, color_schemes["pixel"])
        
        # Create image
        image = Image.new("RGB", (width, height), color=colors["bg"])
        draw = ImageDraw.Draw(image)
        
        # Draw decorative border
        border_width = max(2, width // 128)
        draw.rectangle(
            [(border_width, border_width), (width - border_width, height - border_width)],
            outline=colors["accent"],
            width=border_width
        )
        
        # Add category icon placeholder
        icon_size = min(width, height) // 8
        icon_x = (width - icon_size) // 2
        icon_y = height // 4
        draw.rectangle(
            [(icon_x, icon_y), (icon_x + icon_size, icon_y + icon_size)],
            fill=colors["accent"]
        )
        
        # Add text
        try:
            title_font = ImageFont.truetype("arial.ttf", size=max(16, width // 20))
            desc_font = ImageFont.truetype("arial.ttf", size=max(12, width // 30))
        except:
            title_font = ImageFont.load_default()
            desc_font = ImageFont.load_default()
        
        # Title
        title = f"AI {category.title()} - {style.title()}"
        title_bbox = draw.textbbox((0, 0), title, font=title_font)
        title_width = title_bbox[2] - title_bbox[0]
        draw.text(
            ((width - title_width) // 2, icon_y + icon_size + 20),
            title,
            fill=colors["text"],
            font=title_font
        )
        
        # Prompt preview (truncated)
        prompt_preview = prompt[:50] + "..." if len(prompt) > 50 else prompt
        preview_bbox = draw.textbbox((0, 0), prompt_preview, font=desc_font)
        preview_width = preview_bbox[2] - preview_bbox[0]
        draw.text(
            ((width - preview_width) // 2, icon_y + icon_size + 60),
            prompt_preview,
            fill=colors["text"],
            font=desc_font
        )
        
        # Dimensions info
        dims_text = f"{width}x{height}"
        dims_bbox = draw.textbbox((0, 0), dims_text, font=desc_font)
        dims_width = dims_bbox[2] - dims_bbox[0]
        draw.text(
            ((width - dims_width) // 2, height - 40),
            dims_text,
            fill=colors["accent"],
            font=desc_font
        )
        
        # Save image
        image.save(file_path, "PNG", optimize=True)
    
    def get_style_prompt_prefix(self, style: str) -> str:
        """Get style-specific prompt prefixes"""
        prefixes = {
            "pixel": "Pixel art style, 16-bit inspired, retro gaming aesthetic,",
            "realistic": "Photorealistic, highly detailed, professional game asset,",
            "cartoon": "Cartoon style, vibrant colors, stylized proportions,",
            "fantasy": "Fantasy art style, magical atmosphere, epic fantasy,",
            "scifi": "Sci-fi style, futuristic technology, space age design,",
            "lowpoly": "Low poly 3D style, geometric shapes, minimal vertices,",
            "painterly": "Digital painting style, artistic brushstrokes, hand-painted look,",
            "minimalist": "Minimalist design, clean lines, simple composition,"
        }
        return prefixes.get(style, "")
    
    def get_category_prompt_context(self, category: str) -> str:
        """Get category-specific prompt context"""
        contexts = {
            "characters": "character design, game sprite, RPG character,",
            "environments": "environment concept art, game background, scene design,",
            "ui": "user interface element, game UI component, HUD element,",
            "props": "game prop object, item design, equipment asset,",
            "textures": "seamless texture pattern, tileable material, surface texture,",
            "vfx": "visual effect element, particle effect, magical energy,"
        }
        return contexts.get(category, "")
    
    def build_enhanced_prompt(self, prompt: str, style: str, category: str) -> str:
        """Build an enhanced prompt with style and category context"""
        style_prefix = self.get_style_prompt_prefix(style)
        category_context = self.get_category_prompt_context(category)
        
        enhanced_prompt = f"{style_prefix} {category_context} {prompt}. Professional game asset, clean background, high quality, detailed, optimized for game engines."
        
        return enhanced_prompt.strip()

# Global service instance
ai_service = AIGenerationService()
