import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wand2, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { GeneratedAsset } from "./AssetGenerator";
import { API_BASE } from "@/lib/utils";

interface RealTimeGeneratorProps {
  selectedCategory: string;
  onAssetGenerated: (asset: GeneratedAsset) => void;
}

const RealTimeGenerator = ({ selectedCategory, onAssetGenerated }: RealTimeGeneratorProps) => {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateRealAsset = async () => {
    if (!prompt.trim()) {
      toast.error("Please describe your asset");
      return;
    }

    setIsGenerating(true);
    
    try {
      const stylePrefix = getCategoryContext(selectedCategory);
      const fullPrompt = `${stylePrefix} ${prompt}. Professional game asset, clean background, high quality, detailed. Ultra high resolution.`;
      
      console.log("🎨 Generating real AI asset with prompt:", fullPrompt);
      toast.info("🤖 AI is creating your unique asset...", {
        duration: 3000,
      });

      // Call the backend images API directly (authoritative generation)
      const response = await fetch(`${API_BASE}/imagegen`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          width: 512,
          height: 512,
          model: 'auto'
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Generation failed (${response.status}): ${text}`);
      }

      const { imageUrl } = await response.json();
      
      const asset: GeneratedAsset = {
        id: crypto.randomUUID(),
        prompt,
        category: selectedCategory,
        style: "ai-generated",
        dimensions: "512x512",
        imageUrl,
        createdAt: new Date()
      };

      onAssetGenerated(asset);
      setPrompt("");
      toast.success("✨ Unique AI asset generated!");
      
    } catch (error) {
      console.error('Generation error:', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      toast.error(`Failed to generate asset: ${message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const getCategoryContext = (category: string): string => {
    const contexts = {
      characters: "Character design, game character,",
      environments: "Environment concept art, game environment,",
      ui: "UI game element, interface design,",
      props: "Game prop object, game item,",
      textures: "Seamless texture pattern, game texture,",
      vfx: "Visual effect element, particle effect,"
    };
    return contexts[category as keyof typeof contexts] || "";
  };

  return (
    <Card className="bg-gradient-card shadow-card border-border/50 mb-6">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary animate-pulse" />
          AI Real-Time Generator
        </CardTitle>
        <CardDescription>
          Generate completely unique assets with AI - each one is one-of-a-kind!
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">
            Describe your unique asset
          </label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={getPromptPlaceholder(selectedCategory)}
            className="bg-secondary border-border/50 min-h-16"
          />
        </div>

        <Button 
          variant="generate" 
          size="lg" 
          className="w-full"
          onClick={generateRealAsset}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              AI is creating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Unique Asset with AI
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

const getPromptPlaceholder = (category: string): string => {
  const placeholders = {
    characters: "e.g., A cyberpunk warrior with neon armor and energy weapons...",
    environments: "e.g., A floating crystal city in the clouds with magical waterfalls...",
    ui: "e.g., A futuristic holographic button with glowing edges...",
    props: "e.g., An ancient enchanted staff with swirling magical energy...",
    textures: "e.g., Weathered metal plating with rust and scratches...",
    vfx: "e.g., Explosion effect with bright orange flames and smoke..."
  };
  return placeholders[category as keyof typeof placeholders] || "Describe your asset...";
};

export default RealTimeGenerator;