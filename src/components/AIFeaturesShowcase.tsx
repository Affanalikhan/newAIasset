import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, Cpu } from "lucide-react";

const AIFeaturesShowcase = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <Card className="bg-gradient-card shadow-card border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-primary" />
            Real AI Generation
          </CardTitle>
          <CardDescription>
            Every asset is uniquely created by AI - no templates or presets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary" className="bg-primary/20 text-primary">
            ✨ 100% Unique
          </Badge>
        </CardContent>
      </Card>

      <Card className="bg-gradient-card shadow-card border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Zap className="w-5 h-5 text-yellow-400" />
            Lightning Fast
          </CardTitle>
          <CardDescription>
            Generate professional game assets in seconds, not hours
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400">
            ⚡ 2-5 seconds
          </Badge>
        </CardContent>
      </Card>

      <Card className="bg-gradient-card shadow-card border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Cpu className="w-5 h-5 text-blue-400" />
            Game Engine Ready
          </CardTitle>
          <CardDescription>
            Optimized formats for Unity, Unreal, Godot, and more
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">
            🎮 Universal
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIFeaturesShowcase;