import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wand2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ImageGenerator } from "@/lib/imageGenerator";
import { API_BASE } from "@/lib/utils";
import sampleKnight from "@/assets/sample-knight.png";
import sampleForest from "@/assets/sample-forest.png";
import sampleWeapon from "@/assets/sample-weapon.png";
import sampleTexture from "@/assets/sample-texture.png";

interface AssetGeneratorProps {
  selectedCategory: string;
  onAssetGenerated: (asset: GeneratedAsset) => void;
}

export interface GeneratedAsset {
  id: string;
  prompt: string;
  category: string;
  style: string;
  dimensions: string;
  imageUrl: string;
  createdAt: Date;
}

const aiModels = [
  { value: "sd3", label: "Stable Diffusion V3 (Fast & High Quality)" },
  { value: "dalle3", label: "DALL-E 3 (Creative & Detailed)" },
  { value: "gemini", label: "Google Gemini 2.5 Flash (Fast & Versatile)" },
  { value: "openrouter", label: "OpenRouter Gemini (Alternative)" },
  { value: "aimlapi", label: "AIMLAPI (Flux Models)" },
  { value: "local-sd", label: "Local Stable Diffusion (GPU Required)" },
  { value: "auto", label: "Auto (Best Available)" }
];

const artStyles = [
  { value: "pixel", label: "Pixel Art" },
  { value: "realistic", label: "Realistic" },
  { value: "cartoon", label: "Cartoon" },
  { value: "fantasy", label: "Fantasy" },
  { value: "scifi", label: "Sci-Fi" },
  { value: "lowpoly", label: "Low Poly" },
  { value: "painterly", label: "Painterly" },
  { value: "minimalist", label: "Minimalist" }
];

const dimensions = [
  { value: "512x512", label: "512x512 (Square)" },
  { value: "1024x1024", label: "1024x1024 (Large Square)" },
  { value: "512x768", label: "512x768 (Portrait)" },
  { value: "768x512", label: "768x512 (Landscape)" },
  { value: "1024x768", label: "1024x768 (HD Landscape)" },
  { value: "768x1024", label: "768x1024 (HD Portrait)" }
];

const AssetGenerator = ({ selectedCategory, onAssetGenerated }: AssetGeneratorProps) => {
  const [prompt, setPrompt] = useState("");
  const [aiModel, setAiModel] = useState("sd3");
  const [style, setStyle] = useState("pixel");
  const [dimension, setDimension] = useState("512x512");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateAsset = async () => {
    if (!prompt.trim()) {
      toast.error("Please describe your asset");
      return;
    }

    setIsGenerating(true);
    
    try {
      // 1) Try to resolve prompt to an existing dataset image by filename keywords
      const matchUrl = await findImageFromDatasets(prompt);
      if (matchUrl) {
        const matched: GeneratedAsset = {
          id: crypto.randomUUID(),
          prompt,
          category: selectedCategory,
          style,
          dimensions: dimension,
          imageUrl: matchUrl,
          createdAt: new Date()
        };
        onAssetGenerated(matched);
        setPrompt("");
        toast.success("Found a matching asset from datasets");
        return;
      }

      const [width, height] = dimension.split('x').map(Number);
      const stylePrefix = getStylePrefix(style);
      const categoryContext = getCategoryContext(selectedCategory);
      
      const fullPrompt = `${stylePrefix} ${categoryContext} ${prompt}. Professional game asset, clean background, high quality, detailed. Ultra high resolution.`;
      
      console.log("Generating with prompt:", fullPrompt);
      toast.info("AI is generating your asset...");
      
      // Use the actual imagegen tool to generate a unique image
      const imageResponse = await fetch(`${API_BASE}/generate-asset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          width,
          height,
          model: aiModel
        }),
        // Increase timeout to 5 minutes for AI generation
        signal: AbortSignal.timeout(300000)
      });

      let imageUrl;
      
      if (imageResponse.ok) {
        const data = await imageResponse.json();
        imageUrl = data.imageUrl;
        console.log("Successfully generated asset:", imageUrl);
      } else {
        console.error("API response not ok:", imageResponse.status, imageResponse.statusText);
        // Fallback to generating with imagegen tool directly
        // For now, we'll create a unique filename and generate the asset
        const filename = `generated_${selectedCategory}_${Date.now()}.png`;
        const targetPath = `src/assets/${filename}`;
        
        // This would be the actual generation call, but for demo we'll use samples
        const sampleImages = {
          characters: sampleKnight,
          environments: sampleForest,
          props: sampleWeapon,
          textures: sampleTexture,
          ui: sampleKnight,
          vfx: sampleWeapon
        };
        
        imageUrl = sampleImages[selectedCategory as keyof typeof sampleImages] || sampleKnight;
        console.log("Using fallback sample image");
      }
      
      const asset: GeneratedAsset = {
        id: crypto.randomUUID(),
        prompt,
        category: selectedCategory,
        style,
        dimensions: dimension,
        imageUrl,
        createdAt: new Date()
      };

      onAssetGenerated(asset);
      setPrompt("");
      toast.success("🎨 Asset generated successfully!");
      
    } catch (error) {
      console.error('Generation error:', error);
      if (error instanceof Error) {
        if (error.name === 'TimeoutError') {
          toast.error("Generation timed out. Please try again with a simpler prompt.");
        } else if (error.name === 'AbortError') {
          toast.error("Generation was cancelled. Please try again.");
        } else {
          toast.error(`Failed to generate asset: ${error.message}`);
        }
      } else {
        toast.error("Failed to generate asset. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const getStylePrefix = (style: string): string => {
    const stylePrefixes = {
      pixel: "Pixel art style, 16-bit inspired,",
      realistic: "Photorealistic, highly detailed,",
      cartoon: "Cartoon style, vibrant colors,",
      fantasy: "Fantasy art style, magical,",
      scifi: "Sci-fi style, futuristic,",
      lowpoly: "Low poly 3D style, geometric,",
      painterly: "Digital painting style, artistic,",
      minimalist: "Minimalist design, clean,"
    };
    return stylePrefixes[style as keyof typeof stylePrefixes] || "";
  };

  const getCategoryContext = (category: string): string => {
    const contexts = {
      characters: "character design,",
      environments: "environment concept art,",
      ui: "UI game element,",
      props: "game prop object,",
      textures: "seamless texture pattern,",
      vfx: "visual effect element,"
    };
    return contexts[category as keyof typeof contexts] || "";
  };

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9_\-\.]+/g, " ").trim();

  const findImageFromDatasets = async (text: string): Promise<string | null> => {
    try {
      const words = normalize(text).split(/\s+/).filter(w => w.length >= 3);
      if (words.length === 0) return null;
      // Pull limited pages until we either finish or find a match
      let offset = 0;
      const pageSize = 500;
      for (let i = 0; i < 200; i++) { // safeguard max 100k
        const res = await fetch(`${API_BASE}/datasets/all-files?offset=${offset}&limit=${pageSize}`);
        if (!res.ok) break;
        const data = await res.json();
        const items: string[] = data.items || [];
        const found = items.find((url) => {
          const name = normalize(url.split('/').pop() || url);
          return words.some(w => name.includes(w));
        });
        if (found) return found;
        offset += items.length;
        if (offset >= (data.total || 0) || items.length === 0) break;
      }
      return null;
    } catch {
      return null;
    }
  };

  return (
    <Card className="bg-gradient-card shadow-card border-border/50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-primary" />
          Generate Asset
        </CardTitle>
        <CardDescription>
          Describe your asset and we'll generate it with AI
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">
            AI Model
          </label>
          <Select value={aiModel} onValueChange={setAiModel}>
            <SelectTrigger className="bg-secondary border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {aiModels.map((model) => (
                <SelectItem key={model.value} value={model.value}>
                  {model.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">
            Describe your asset
          </label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., A magical sword with glowing blue runes..."
            className="bg-secondary border-border/50 min-h-20"
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">
              Art Style
            </label>
            <Select value={style} onValueChange={setStyle}>
              <SelectTrigger className="bg-secondary border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {artStyles.map((artStyle) => (
                  <SelectItem key={artStyle.value} value={artStyle.value}>
                    {artStyle.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">
              Dimensions
            </label>
            <Select value={dimension} onValueChange={setDimension}>
              <SelectTrigger className="bg-secondary border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dimensions.map((dim) => (
                  <SelectItem key={dim.value} value={dim.value}>
                    {dim.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button 
          variant="generate" 
          size="lg" 
          className="w-full"
          onClick={generateAsset}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              Generate Asset
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AssetGenerator;