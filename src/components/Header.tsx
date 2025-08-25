import { Button } from "@/components/ui/button";
import { Download, Github, Sparkles } from "lucide-react";
import { API_BASE } from "@/lib/utils";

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
        <Button asChild variant="ghost" size="sm">
          <a href={`${API_BASE}/datasets`} target="_blank" rel="noreferrer">
            <Download className="w-4 h-4" />
            Export All Assets
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href="https://github.com/Affanalikhan/genart-palette-play" target="_blank" rel="noreferrer">
            <Github className="w-4 h-4" />
            GitHub
          </a>
        </Button>
      </div>
    </header>
  );
};

export default Header;