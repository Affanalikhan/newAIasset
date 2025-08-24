import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Eye, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { GeneratedAsset } from "./AssetGenerator";

interface GeneratedAssetsProps {
  assets: GeneratedAsset[];
  onAssetDelete: (assetId: string) => void;
}

const GeneratedAssets = ({ assets, onAssetDelete }: GeneratedAssetsProps) => {
  const [selectedAsset, setSelectedAsset] = useState<GeneratedAsset | null>(null);

  const downloadAsset = async (asset: GeneratedAsset) => {
    try {
      // Create a downloadable link for the asset
      const link = document.createElement('a');
      link.href = asset.imageUrl;
      link.download = `${asset.category}_${asset.style}_${asset.id.slice(0, 8)}.png`;
      
      // For imported assets, we need to fetch the image data
      if (asset.imageUrl.startsWith('/src/')) {
        const response = await fetch(asset.imageUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } else {
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
      toast.success("Asset downloaded! Compatible with Unity, Unreal, Godot and more!");
    } catch (error) {
      toast.error("Failed to download asset");
    }
  };

  const copyPrompt = (prompt: string) => {
    navigator.clipboard.writeText(prompt);
    toast.success("Prompt copied to clipboard!");
  };

  const deleteAsset = (assetId: string) => {
    onAssetDelete(assetId);
    toast.success("Asset deleted");
  };

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-gradient-category flex items-center justify-center mb-4">
          <Eye className="w-8 h-8 text-primary-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">No assets yet</h3>
        <p className="text-muted-foreground max-w-sm">
          Generate your first graphical asset to get started!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Generated Assets</h2>
        <Badge variant="secondary">{assets.length} assets generated</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((asset) => (
          <Card key={asset.id} className="bg-gradient-card shadow-card border-border/50 hover:shadow-elevated transition-all duration-300">
            <CardContent className="p-4">
              <div className="aspect-square rounded-lg overflow-hidden mb-3 bg-secondary/50">
                <img
                  src={asset.imageUrl}
                  alt={asset.prompt}
                  className="w-full h-full object-cover"
                />
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="font-medium text-foreground text-sm line-clamp-2">
                    {asset.prompt}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {asset.style}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {asset.dimensions}
                    </Badge>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button 
                    size="sm" 
                    variant="hero"
                    onClick={() => downloadAsset(asset)}
                    className="flex-1"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={() => copyPrompt(asset.prompt)}
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={() => deleteAsset(asset.id)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default GeneratedAssets;