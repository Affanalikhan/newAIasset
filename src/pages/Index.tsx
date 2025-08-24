import { useState, useCallback } from "react";
import Header from "@/components/Header";
import AssetCategories from "@/components/AssetCategories";
import AssetGenerator from "@/components/AssetGenerator";
import RealTimeGenerator from "@/components/RealTimeGenerator";
import GeneratedAssets from "@/components/GeneratedAssets";
import EngineCompatibility from "@/components/EngineCompatibility";
import AIFeaturesShowcase from "@/components/AIFeaturesShowcase";
import DemoAssets from "@/components/DemoAssets";
import type { GeneratedAsset } from "@/components/AssetGenerator";

const Index = () => {
  const [selectedCategory, setSelectedCategory] = useState("characters");
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAsset[]>([]);

  const handleAssetGenerated = useCallback((asset: GeneratedAsset) => {
    setGeneratedAssets(prev => [asset, ...prev]);
  }, []);

  const handleAssetDelete = (assetId: string) => {
    setGeneratedAssets(prev => prev.filter(asset => asset.id !== assetId));
  };

  return (
    <div className="min-h-screen bg-background">
      <DemoAssets onAssetAdded={handleAssetGenerated} />
      <Header />
      
      <main className="container mx-auto px-6 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4">
            <span className="gradient-text">AI Graphical Asset Generator</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-6">
            Generate stunning graphical assets with AI. From characters to textures, 
            create professional-quality assets for games, animations, and digital projects in seconds.
          </p>
          <EngineCompatibility />
        </div>

        {/* AI Features Showcase */}
        <AIFeaturesShowcase />

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Sidebar - Categories */}
          <div className="lg:col-span-1">
            <AssetCategories 
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
            />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {/* Real-Time AI Generator */}
            <RealTimeGenerator 
              selectedCategory={selectedCategory}
              onAssetGenerated={handleAssetGenerated}
            />

            {/* Asset Generator */}
            <AssetGenerator
              selectedCategory={selectedCategory}
              onAssetGenerated={handleAssetGenerated}
            />

            {/* Generated Assets */}
            <GeneratedAssets 
              assets={generatedAssets}
              onAssetDelete={handleAssetDelete}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;