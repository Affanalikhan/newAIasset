import { Button } from "@/components/ui/button";
import { BarChart3, ShoppingCart, Shield, Github, Sparkles, Images } from "lucide-react";
import { Link } from "react-router-dom";
import { API_BASE } from "@/lib/utils";
import { useEffect, useState } from "react";

const Header = () => {
  const [githubUrl, setGithubUrl] = useState<string>("https://github.com/Affanalikhan/genart-palette-play");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/github-url`).then(async (r) => {
      if (!r.ok) return;
      const data = await r.json();
      if (data?.url) setGithubUrl(data.url);
    }).catch(() => {});
    
    // Check login status
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(loggedIn);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("currentUser");
    setIsLoggedIn(false);
    window.location.href = "/";
  };

  return (
    <header className="flex items-center justify-between p-6 border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <Link to="/" className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-gradient-hero shadow-glow">
          <Sparkles className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">AI Graphical Assets</h1>
          <p className="text-sm text-muted-foreground">Powered by AI</p>
        </div>
      </Link>
      
      <nav className="flex items-center gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link to="/available-assets">
            <Images className="w-4 h-4 mr-2" />
            Available Assets
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link to="/analytics">
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link to="/marketplace">
            <ShoppingCart className="w-4 h-4 mr-2" />
            Marketplace
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/login">
            <Shield className="w-4 h-4 mr-2" />
            Admin
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={githubUrl} target="_blank" rel="noreferrer">
            <Github className="w-4 h-4 mr-2" />
            GitHub
          </a>
        </Button>
        
        {isLoggedIn ? (
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            Log Out
          </Button>
        ) : (
          <>
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Log In</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/signup">Sign Up</Link>
            </Button>
          </>
        )}
      </nav>
    </header>
  );
};

export default Header;