import { useEffect } from "react";
import type { GeneratedAsset } from "./AssetGenerator";
import sampleKnight from "@/assets/sample-knight.png";
import sampleForest from "@/assets/sample-forest.png";
import sampleWeapon from "@/assets/sample-weapon.png";
import sampleTexture from "@/assets/sample-texture.png";

interface DemoAssetsProps {
  onAssetAdded: (asset: GeneratedAsset) => void;
}

const DemoAssets = ({ onAssetAdded }: DemoAssetsProps) => {
  useEffect(() => {
    // Add demo assets on component mount
    const demoAssets: GeneratedAsset[] = [
      {
        id: "demo-knight",
        prompt: "A brave knight in shining silver armor holding a glowing blue sword",
        category: "characters",
        style: "pixel",
        dimensions: "512x512",
        imageUrl: sampleKnight,
        createdAt: new Date(Date.now() - 3600000) // 1 hour ago
      },
      {
        id: "demo-forest",
        prompt: "Mystical woodland with glowing mushrooms and ancient trees",
        category: "environments",
        style: "lowpoly",
        dimensions: "768x512",
        imageUrl: sampleForest,
        createdAt: new Date(Date.now() - 1800000) // 30 minutes ago
      },
      {
        id: "demo-weapon",
        prompt: "High-tech plasma rifle with glowing energy core and metallic details",
        category: "props",
        style: "scifi",
        dimensions: "512x512",
        imageUrl: sampleWeapon,
        createdAt: new Date(Date.now() - 900000) // 15 minutes ago
      },
      {
        id: "demo-texture",
        prompt: "Stone brick wall texture with moss and weathering",
        category: "textures",
        style: "realistic",
        dimensions: "512x512",
        imageUrl: sampleTexture,
        createdAt: new Date(Date.now() - 300000) // 5 minutes ago
      }
    ];

    // Add demo assets one by one with slight delays
    demoAssets.forEach((asset, index) => {
      setTimeout(() => {
        onAssetAdded(asset);
      }, index * 500);
    });
  }, [onAssetAdded]);

  return null; // This component doesn't render anything
};

export default DemoAssets;