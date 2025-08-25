import { toast } from "sonner";

interface GenerateImageParams {
  prompt: string;
  width: number;
  height: number;
  model?: 'flux.schnell' | 'flux.dev';
}

import { API_BASE } from "@/lib/utils";

export class ImageGenerator {
  static async generateImage(params: GenerateImageParams): Promise<string> {
    try {
      // For demo purposes, we'll use the imagegen tool through a simulated API call
      // In a real implementation, this would be connected to your actual image generation service
      
      const response = await fetch(`${API_BASE}/imagegen`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.imageUrl;
    } catch (error) {
      console.error('Image generation error:', error);
      
      // Fallback to sample images for demonstration
      const sampleImages = [
        '/src/assets/sample-knight.png',
        '/src/assets/sample-forest.png', 
        '/src/assets/sample-weapon.png',
        '/src/assets/sample-texture.png'
      ];
      
      const randomImage = sampleImages[Math.floor(Math.random() * sampleImages.length)];
      toast.info("Using sample image for demonstration");
      return randomImage;
    }
  }
}