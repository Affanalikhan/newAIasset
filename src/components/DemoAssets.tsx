import { useEffect } from "react";
import type { GeneratedAsset } from "./AssetGenerator";
import sampleKnight from "@/assets/sample-knight.png";
import sampleForest from "@/assets/sample-forest.png";
import sampleWeapon from "@/assets/sample-weapon.png";
import sampleTexture from "@/assets/sample-texture.png";
import cyberNinja from "@/assets/generated/cyber_ninja_demo.png";
import crystalCave from "@/assets/generated/crystal_cave_demo.png";
import goldenScepter from "@/assets/generated/golden_scepter_demo.png";
import magicPortal from "@/assets/generated/magic_portal_demo.png";

interface DemoAssetsProps {
  onAssetAdded: (asset: GeneratedAsset) => void;
}

const DemoAssets = ({ onAssetAdded }: DemoAssetsProps) => {
  useEffect(() => {
    // Add demo assets on component mount - mix of samples and AI generated
    const demoAssets: GeneratedAsset[] = [
      {
        id: "demo-cyber-ninja",
        prompt: "A futuristic cyber ninja with glowing blue circuits on black armor, wielding energy katanas",
        category: "characters",
        style: "ai-generated",
        dimensions: "512x512",
        imageUrl: cyberNinja,
        createdAt: new Date(Date.now() - 7200000) // 2 hours ago
      },
      {
        id: "demo-crystal-cave",
        prompt: "A mystical crystal cave with floating gems and ethereal light rays",
        category: "environments",
        style: "ai-generated",
        dimensions: "768x512",
        imageUrl: crystalCave,
        createdAt: new Date(Date.now() - 5400000) // 1.5 hours ago
      },
      {
        id: "demo-golden-scepter",
        prompt: "A legendary golden scepter with embedded emeralds and magical runes",
        category: "props",
        style: "ai-generated",
        dimensions: "512x512",
        imageUrl: goldenScepter,
        createdAt: new Date(Date.now() - 3600000) // 1 hour ago
      },
      {
        id: "demo-magic-portal",
        prompt: "Swirling magical portal with purple energy and sparkling particles",
        category: "vfx",
        style: "ai-generated",
        dimensions: "512x512",
        imageUrl: magicPortal,
        createdAt: new Date(Date.now() - 1800000) // 30 minutes ago
      },
      {
        id: "demo-knight",
        prompt: "A brave knight in shining silver armor holding a glowing blue sword",
        category: "characters",
        style: "pixel",
        dimensions: "512x512",
        imageUrl: sampleKnight,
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

    // Add demo assets one by one with slight delays for a nice loading effect
    demoAssets.forEach((asset, index) => {
      setTimeout(() => {
        onAssetAdded(asset);
      }, index * 800);
    });
  }, [onAssetAdded]);

  return null; // This component doesn't render anything
};

export default DemoAssets;