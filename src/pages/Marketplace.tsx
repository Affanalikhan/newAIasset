import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Plus, Search, TrendingUp, DollarSign, User, Heart, Eye } from "lucide-react";

interface MarketplaceAsset {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrl: string;
  seller: string;
  sellerId: string;
  category: string;
  tags: string[];
  likes: number;
  views: number;
  createdAt: string;
}

const Marketplace = () => {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<MarketplaceAsset[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const categories = ["all", "Characters", "Environments", "UI Elements", "Icons", "Textures", "3D Models"];

  useEffect(() => {
    // Check login status
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(loggedIn);
    
    if (loggedIn) {
      const user = localStorage.getItem("currentUser");
      if (user) {
        setCurrentUser(JSON.parse(user));
      }
    }

    // Load marketplace assets
    loadMarketplaceAssets();
  }, []);

  const loadMarketplaceAssets = () => {
    const stored = localStorage.getItem("marketplaceAssets") || "[]";
    const marketplaceAssets = JSON.parse(stored);
    
    // Add some demo assets if empty
    if (marketplaceAssets.length === 0) {
      const demoAssets: MarketplaceAsset[] = [
        {
          id: "demo1",
          title: "Futuristic UI Kit",
          description: "Complete UI kit with 50+ components for sci-fi interfaces",
          price: 4.99,
          imageUrl: "/placeholder-ui.png",
          seller: "DesignPro",
          sellerId: "demo_user_1",
          category: "UI Elements",
          tags: ["ui", "futuristic", "sci-fi", "kit"],
          likes: 145,
          views: 1203,
          createdAt: new Date().toISOString()
        },
        {
          id: "demo2",
          title: "Fantasy Character Pack",
          description: "10 high-quality fantasy character sprites with animations",
          price: 4.50,
          imageUrl: "/placeholder-character.png",
          seller: "ArtMaster",
          sellerId: "demo_user_2",
          category: "Characters",
          tags: ["fantasy", "characters", "sprites", "animated"],
          likes: 289,
          views: 2156,
          createdAt: new Date().toISOString()
        },
        {
          id: "demo3",
          title: "Abstract Icon Set",
          description: "200+ minimalist icons perfect for modern apps",
          price: 3.99,
          imageUrl: "/placeholder-icons.png",
          seller: "IconCraft",
          sellerId: "demo_user_3",
          category: "Icons",
          tags: ["icons", "minimalist", "abstract", "modern"],
          likes: 421,
          views: 3890,
          createdAt: new Date().toISOString()
        },
      ];
      localStorage.setItem("marketplaceAssets", JSON.stringify(demoAssets));
      setAssets(demoAssets);
    } else {
      setAssets(marketplaceAssets);
    }
  };

  const filteredAssets = assets.filter(asset => {
    const matchesSearch = asset.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         asset.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         asset.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === "all" || asset.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleLike = (assetId: string) => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    const updatedAssets = assets.map(asset => {
      if (asset.id === assetId) {
        return { ...asset, likes: asset.likes + 1 };
      }
      return asset;
    });
    setAssets(updatedAssets);
    localStorage.setItem("marketplaceAssets", JSON.stringify(updatedAssets));
  };

  const handlePurchase = (asset: MarketplaceAsset) => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    // Calculate commission (1% to admin)
    const adminCommission = asset.price * 0.01;
    const sellerAmount = asset.price - adminCommission;

    // Simulate purchase
    alert(
      `Purchase successful!\n\n` +
      `Asset: "${asset.title}"\n` +
      `Total: $${asset.price.toFixed(2)}\n` +
      `Seller receives: $${sellerAmount.toFixed(2)}\n` +
      `Platform fee (1%): $${adminCommission.toFixed(2)}`
    );
    
    // Record transaction
    const transaction = {
      id: `txn_${Date.now()}_${Math.random()}`,
      assetId: asset.id,
      assetTitle: asset.title,
      buyerId: currentUser.id,
      buyerName: currentUser.username,
      sellerId: asset.sellerId,
      sellerName: asset.seller,
      totalPrice: asset.price,
      sellerAmount: sellerAmount,
      adminCommission: adminCommission,
      purchasedAt: new Date().toISOString()
    };

    // Add to transactions log
    const transactions = JSON.parse(localStorage.getItem("transactions") || "[]");
    transactions.push(transaction);
    localStorage.setItem("transactions", JSON.stringify(transactions));

    // Update admin revenue
    const adminRevenue = parseFloat(localStorage.getItem("adminRevenue") || "0");
    localStorage.setItem("adminRevenue", (adminRevenue + adminCommission).toString());
    
    // Add to user's purchased assets
    const purchases = JSON.parse(localStorage.getItem(`purchases_${currentUser.id}`) || "[]");
    purchases.push({
      ...asset,
      transaction,
      purchasedAt: new Date().toISOString()
    });
    localStorage.setItem(`purchases_${currentUser.id}`, JSON.stringify(purchases));

    // Update seller's earnings
    const sellerEarnings = JSON.parse(localStorage.getItem(`earnings_${asset.sellerId}`) || "[]");
    sellerEarnings.push({
      transactionId: transaction.id,
      assetTitle: asset.title,
      amount: sellerAmount,
      commission: adminCommission,
      date: new Date().toISOString()
    });
    localStorage.setItem(`earnings_${asset.sellerId}`, JSON.stringify(sellerEarnings));
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
              <ShoppingCart className="w-8 h-8 text-primary" />
              Asset Marketplace
            </h1>
            <p className="text-muted-foreground">
              Buy and sell high-quality digital assets
            </p>
          </div>
          {isLoggedIn && (
            <Button onClick={() => navigate("/marketplace/sell")} size="lg">
              <Plus className="w-4 h-4 mr-2" />
              Sell Your Assets
            </Button>
          )}
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Assets</p>
                  <p className="text-2xl font-bold">{assets.length}</p>
                </div>
                <ShoppingCart className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Sellers</p>
                  <p className="text-2xl font-bold">{new Set(assets.map(a => a.sellerId)).size}</p>
                </div>
                <User className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Price</p>
                  <p className="text-2xl font-bold">
                    ${(assets.reduce((sum, a) => sum + a.price, 0) / assets.length || 0).toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Views</p>
                  <p className="text-2xl font-bold">
                    {assets.reduce((sum, a) => sum + a.views, 0).toLocaleString()}
                  </p>
                </div>
                <Eye className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search assets, tags, or sellers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="whitespace-nowrap"
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        {/* Assets Grid */}
        {filteredAssets.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No assets found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search or filters
              </p>
              {isLoggedIn && (
                <Button onClick={() => navigate("/marketplace/sell")}>
                  <Plus className="w-4 h-4 mr-2" />
                  List Your First Asset
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAssets.map((asset) => (
              <Card key={asset.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-square bg-muted relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
                    <div className="text-center p-4">
                      <ShoppingCart className="w-12 h-12 mx-auto mb-2 text-primary" />
                      <p className="text-sm font-medium">{asset.title}</p>
                    </div>
                  </div>
                  <div className="absolute top-2 right-2 flex gap-2">
                    <Badge variant="secondary" className="bg-background/80 backdrop-blur">
                      ${asset.price}
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-1 truncate">{asset.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {asset.description}
                  </p>
                  
                  <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span>{asset.seller}</span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-3">
                    {asset.tags.slice(0, 3).map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-center justify-between mb-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="w-4 h-4" />
                        {asset.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-4 h-4" />
                        {asset.views}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleLike(asset.id)}
                    >
                      <Heart className="w-3 h-3 mr-1" />
                      Like
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => handlePurchase(asset)}
                    >
                      <ShoppingCart className="w-3 h-3 mr-1" />
                      Buy
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Trending Section */}
        {assets.length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Trending This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {assets
                  .sort((a, b) => b.views - a.views)
                  .slice(0, 3)
                  .map((asset, index) => (
                    <div key={asset.id} className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                        #{index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{asset.title}</p>
                        <p className="text-sm text-muted-foreground">{asset.views} views</p>
                      </div>
                      <Badge variant="secondary">${asset.price}</Badge>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Marketplace;
