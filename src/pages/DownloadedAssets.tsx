import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Lock } from "lucide-react";

interface DownloadedAsset {
  id: string;
  file: string;
  filename: string;
  display_name: string;
  category?: string;
  downloadedAt: string;
}

const DownloadedAssets = () => {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<DownloadedAsset[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Check if user is logged in
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const currentUser = localStorage.getItem("currentUser");

    if (!isLoggedIn || !currentUser) {
      // Redirect to login if not authenticated
      navigate("/login");
      return;
    }

    const userData = JSON.parse(currentUser);
    setUser(userData);

    // Load downloaded assets from localStorage
    const downloaded = localStorage.getItem(`downloads_${userData.id}`) || "[]";
    setAssets(JSON.parse(downloaded));
  }, [navigate]);

  const handleDelete = (assetId: string) => {
    const updatedAssets = assets.filter(asset => asset.id !== assetId);
    setAssets(updatedAssets);
    
    // Update localStorage
    if (user) {
      localStorage.setItem(`downloads_${user.id}`, JSON.stringify(updatedAssets));
    }
  };

  const handleDownload = (asset: DownloadedAsset) => {
    const link = document.createElement('a');
    link.href = asset.file;
    link.download = asset.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Lock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg mb-4">Please log in to view your downloaded assets</p>
            <Button onClick={() => navigate("/login")}>Log In</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            My Downloaded Assets
          </h1>
          <p className="text-muted-foreground">
            Welcome back, {user.username}! Here are your downloaded assets.
          </p>
        </div>

        {assets.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <Download className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No downloads yet</h3>
              <p className="text-muted-foreground mb-4">
                Start downloading assets from the Available Assets page
              </p>
              <Button onClick={() => navigate("/available-assets")}>
                Browse Available Assets
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {assets.map((asset) => (
              <Card key={asset.id} className="overflow-hidden">
                <div className="aspect-square bg-muted">
                  <img
                    src={asset.file}
                    alt={asset.display_name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = 'none';
                    }}
                  />
                </div>
                <CardContent className="p-4">
                  <h3 className="font-medium text-sm mb-1 truncate" title={asset.display_name}>
                    {asset.display_name}
                  </h3>
                  {asset.category && (
                    <p className="text-xs text-muted-foreground mb-3">
                      {asset.category}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mb-3">
                    Downloaded: {new Date(asset.downloadedAt).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleDownload(asset)}
                    >
                      <Download className="w-3 h-3 mr-1" />
                      Download
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(asset.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DownloadedAssets;
