import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wand2, Loader2, Download, Eye, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface GeneratedAsset {
  id: string;
  imageUrl: string;
  prompt: string;
  category: string;
  style: string;
  dimensions: string;
}

interface AssetGenerationDialogProps {
  onAssetGenerated?: (asset: GeneratedAsset) => void;
}

const AssetGenerationDialog = ({ onAssetGenerated }: AssetGenerationDialogProps) => {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [width, setWidth] = useState("512");
  const [height, setHeight] = useState("512");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAsset, setGeneratedAsset] = useState<GeneratedAsset | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const presetSizes = [
    { label: "Square (512x512)", width: 512, height: 512 },
    { label: "Portrait (512x768)", width: 512, height: 768 },
    { label: "Landscape (768x512)", width: 768, height: 512 },
    { label: "Large Square (1024x1024)", width: 1024, height: 1024 },
  ];

  const promptSuggestions = [
    "fantasy dragon breathing fire",
    "cyberpunk city street at night",
    "magical forest with glowing mushrooms",
    "space station interior sci-fi",
    "medieval castle on a hill",
    "underwater coral reef scene",
    "steampunk mechanical device",
    "anime character portrait",
  ];

  const generateAsset = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    setGeneratedAsset(null);
    setShowPreview(false);

    try {
      const response = await fetch("/api/available-assets/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          width: parseInt(width),
          height: parseInt(height),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Generation failed");
      }

      const data = await response.json();
      const newAsset = data.asset;
      
      setGeneratedAsset(newAsset);
      setShowPreview(true);
      
      toast.success(data.message || "Asset generated successfully!");
      
      // Notify parent component
      onAssetGenerated(newAsset);
      
    } catch (error) {
      console.error("Generation error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate asset");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadAsset = async (asset: GeneratedAsset) => {
    try {
      const link = document.createElement('a');
      link.href = asset.file;
      link.download = asset.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Downloaded "${asset.display_name}"`);
    } catch (error) {
      toast.error("Failed to download asset");
    }
  };

  const copyImageUrl = (asset: GeneratedAsset) => {
    const fullUrl = `${window.location.origin}${asset.file}`;
    navigator.clipboard.writeText(fullUrl);
    toast.success("Image URL copied to clipboard!");
  };

  const handleClose = () => {
    setOpen(false);
    setGeneratedAsset(null);
    setShowPreview(false);
    setPrompt("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
          <Wand2 className="w-4 h-4 mr-2" />
          Generate AI Asset
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Generate AI Asset
          </DialogTitle>
          <DialogDescription>
            Create a custom asset using AI. Your generated asset will be added to the available assets collection.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Prompt Input */}
          <div className="space-y-2">
            <Label htmlFor="prompt">Prompt</Label>
            <Input
              id="prompt"
              placeholder="Describe the asset you want to generate..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isGenerating}
            />
            
            {/* Prompt Suggestions */}
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-sm text-muted-foreground">Quick ideas:</span>
              {promptSuggestions.slice(0, 4).map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs"
                  onClick={() => setPrompt(suggestion)}
                  disabled={isGenerating}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preset Size</Label>
              <Select
                value={`${width}x${height}`}
                onValueChange={(value) => {
                  const preset = presetSizes.find(p => `${p.width}x${p.height}` === value);
                  if (preset) {
                    setWidth(preset.width.toString());
                    setHeight(preset.height.toString());
                  }
                }}
                disabled={isGenerating}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {presetSizes.map((preset) => (
                    <SelectItem key={`${preset.width}x${preset.height}`} value={`${preset.width}x${preset.height}`}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Custom Size</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Width"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  disabled={isGenerating}
                  type="number"
                  min="64"
                  max="2048"
                />
                <Input
                  placeholder="Height"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  disabled={isGenerating}
                  type="number"
                  min="64"
                  max="2048"
                />
              </div>
            </div>
          </div>

          {/* Generated Asset Preview */}
          {showPreview && generatedAsset && (
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-secondary/50 flex-shrink-0">
                    <img
                      src={generatedAsset.file}
                      alt={generatedAsset.display_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground mb-1">
                      {generatedAsset.display_name}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {generatedAsset.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {generatedAsset.size && (
                        <Badge variant="outline" className="text-xs">
                          {generatedAsset.size}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadAsset(generatedAsset)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyImageUrl(generatedAsset)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Generation Status */}
          {isGenerating && (
            <div className="flex items-center justify-center p-8 text-center">
              <div className="space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Generating your asset... This may take a few moments.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {generatedAsset && (
              <p className="text-sm text-muted-foreground">
                Asset added to collection!
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={handleClose} disabled={isGenerating}>
              {generatedAsset ? "Close" : "Cancel"}
            </Button>
            <Button 
              onClick={generateAsset} 
              disabled={isGenerating || !prompt.trim()}
              variant="default"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-2" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AssetGenerationDialog;
