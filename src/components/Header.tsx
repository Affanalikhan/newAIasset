import { Button } from "@/components/ui/button";
import { Download, Github, Sparkles } from "lucide-react";

const Header = () => {
  return (
    <header className="flex items-center justify-between p-6 border-b border-border/50">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-gradient-hero shadow-glow">
          <Sparkles className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">AI Graphical Assets</h1>
          <p className="text-sm text-muted-foreground">Powered by AI</p>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm">
          <Download className="w-4 h-4" />
          Export All Assets
        </Button>
        <Button variant="ghost" size="sm">
          <Github className="w-4 h-4" />
          GitHub
        </Button>
      </div>
    </header>
  );
};

export default Header;