import { Button } from "@/components/ui/button";
import { Download, Github, Sparkles } from "lucide-react";
import { API_BASE } from "@/lib/utils";
import { useEffect, useState } from "react";

const Header = () => {
  const [githubUrl, setGithubUrl] = useState<string>("https://github.com/Affanalikhan/genart-palette-play");

  useEffect(() => {
    fetch(`${API_BASE}/github-url`).then(async (r) => {
      if (!r.ok) return;
      const data = await r.json();
      if (data?.url) setGithubUrl(data.url);
    }).catch(() => {});
  }, []);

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
          <a href={`${API_BASE}/downloads/all-assets`} target="_blank" rel="noreferrer">
            <Download className="w-4 h-4" />
            Export All Assets
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href="/datasets">
            Available Assets
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={githubUrl} target="_blank" rel="noreferrer">
            <Github className="w-4 h-4" />
            GitHub
          </a>
        </Button>
      </div>
    </header>
  );
};

export default Header;