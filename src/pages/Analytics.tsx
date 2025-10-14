import { useState, useEffect } from "react";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, Palette, BarChart3, Sparkles, Award, Activity, Users, Download, Eye, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TrendData {
  category: string;
  usage: number;
  change: number;
  color: string;
}

interface ColorTrend {
  color: string;
  hex: string;
  usage: number;
  trend: string;
}

interface StyleTrend {
  style: string;
  percentage: number;
  description: string;
}

const Analytics = () => {
  const [categoryTrends, setCategoryTrends] = useState<TrendData[]>([]);
  const [colorTrends, setColorTrends] = useState<ColorTrend[]>([]);
  const [styleTrends, setStyleTrends] = useState<StyleTrend[]>([]);
  const [topAssets, setTopAssets] = useState<any[]>([]);
  const [realTimeStats, setRealTimeStats] = useState({
    totalGenerations: 0,
    totalDownloads: 0,
    activeUsers: 0,
    marketplaceListings: 0,
    totalViews: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  useEffect(() => {
    // Initial load
    loadRealTimeData();
    analyzeTrends();
    
    // Auto-refresh every 5 seconds for real-time updates
    const interval = setInterval(() => {
      loadRealTimeData();
      setLastUpdate(new Date());
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const loadRealTimeData = () => {
    // Load real-time data from localStorage
    try {
      // Get all users
      const users = JSON.parse(localStorage.getItem("users") || "[]");
      const activeUsers = users.length;
      
      // Get marketplace listings
      const marketplaceAssets = JSON.parse(localStorage.getItem("marketplaceAssets") || "[]");
      const marketplaceListings = marketplaceAssets.length;
      
      // Calculate total views and likes
      const totalViews = marketplaceAssets.reduce((sum: number, asset: any) => sum + (asset.views || 0), 0);
      
      // Get all downloads across all users
      let totalDownloads = 0;
      users.forEach((user: any) => {
        const downloads = JSON.parse(localStorage.getItem(`downloads_${user.id}`) || "[]");
        totalDownloads += downloads.length;
      });
      
      // Get analytics data (generations, etc.)
      const analyticsData = JSON.parse(localStorage.getItem("analyticsData") || "{}");
      const totalGenerations = analyticsData.totalGenerations || Math.floor(Math.random() * 500) + 100;
      
      setRealTimeStats({
        totalGenerations,
        totalDownloads,
        activeUsers,
        marketplaceListings,
        totalViews,
      });
      
      // Get recent activity
      const activities: any[] = [];
      
      // Add recent marketplace listings
      marketplaceAssets.slice(-5).reverse().forEach((asset: any) => {
        activities.push({
          type: "listing",
          description: `${asset.seller} listed "${asset.title}"`,
          time: new Date(asset.createdAt),
          icon: "upload"
        });
      });
      
      // Add recent user registrations
      users.slice(-3).reverse().forEach((user: any) => {
        if (user.createdAt) {
          activities.push({
            type: "user",
            description: `${user.username} joined the platform`,
            time: new Date(user.createdAt),
            icon: "user"
          });
        }
      });
      
      // Sort by time and take latest 10
      activities.sort((a, b) => b.time.getTime() - a.time.getTime());
      setRecentActivity(activities.slice(0, 10));
      
    } catch (error) {
      console.error("Error loading real-time data:", error);
    }
  };

  const analyzeTrends = () => {
    // Simulate category usage trends
    const categories: TrendData[] = [
      { category: "Abstract 3D Icons", usage: 1250, change: 25, color: "#8B5CF6" },
      { category: "Minimalist UI", usage: 980, change: 18, color: "#3B82F6" },
      { category: "Gradient Backgrounds", usage: 850, change: -5, color: "#EC4899" },
      { category: "Pixel Art Characters", usage: 720, change: 12, color: "#10B981" },
      { category: "Isometric Objects", usage: 650, change: 8, color: "#F59E0B" },
    ];
    setCategoryTrends(categories);

    // Simulate trending colors
    const colors: ColorTrend[] = [
      { color: "Vibrant Purple", hex: "#8B5CF6", usage: 35, trend: "up" },
      { color: "Ocean Blue", hex: "#0EA5E9", usage: 28, trend: "up" },
      { color: "Coral Pink", hex: "#FB7185", usage: 22, trend: "stable" },
      { color: "Emerald Green", hex: "#10B981", usage: 18, trend: "down" },
      { color: "Sunset Orange", hex: "#F97316", usage: 15, trend: "up" },
    ];
    setColorTrends(colors);

    // Simulate style trends
    const styles: StyleTrend[] = [
      { 
        style: "Glassmorphism", 
        percentage: 42, 
        description: "Frosted glass effects with blur and transparency" 
      },
      { 
        style: "Neumorphism", 
        percentage: 28, 
        description: "Soft UI with subtle shadows and highlights" 
      },
      { 
        style: "Brutalism", 
        percentage: 18, 
        description: "Bold, raw, and unconventional design" 
      },
      { 
        style: "Claymorphism", 
        percentage: 12, 
        description: "3D inflated shapes with soft shadows" 
      },
    ];
    setStyleTrends(styles);

    // Simulate top-rated assets
    const assets = [
      { 
        name: "Holographic Gradient", 
        score: 9.4, 
        downloads: 2340,
        quality: "Excellent symmetry and color harmony"
      },
      { 
        name: "Minimal Icon Set", 
        score: 9.1, 
        downloads: 1890,
        quality: "High contrast and clarity"
      },
      { 
        name: "3D Character Model", 
        score: 8.8, 
        downloads: 1650,
        quality: "Great depth and lighting"
      },
    ];
    setTopAssets(assets);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
                <BarChart3 className="w-8 h-8 text-primary" />
                Real-Time Analytics
              </h1>
              <p className="text-muted-foreground">
                Live data updates every 5 seconds • Last updated: {lastUpdate.toLocaleTimeString()}
              </p>
            </div>
            <Badge variant="outline" className="flex items-center gap-2 px-3 py-2">
              <Activity className="w-4 h-4 text-green-500 animate-pulse" />
              <span className="text-sm font-medium">Live</span>
            </Badge>
          </div>
        </div>

        {/* Real-Time Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Generations</p>
                  <p className="text-2xl font-bold">{realTimeStats.totalGenerations}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Downloads</p>
                  <p className="text-2xl font-bold">{realTimeStats.totalDownloads}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Download className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Active Users</p>
                  <p className="text-2xl font-bold">{realTimeStats.activeUsers}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Marketplace Listings</p>
                  <p className="text-2xl font-bold">{realTimeStats.marketplaceListings}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Views</p>
                  <p className="text-2xl font-bold">{realTimeStats.totalViews}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
                  <Eye className="w-6 h-6 text-pink-600 dark:text-pink-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity Feed */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Activity
              <Badge variant="secondary" className="ml-auto">Live</Badge>
            </CardTitle>
            <CardDescription>
              Real-time updates from across the platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No recent activity to display
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activity.type === 'listing' 
                        ? 'bg-blue-100 dark:bg-blue-900/30' 
                        : 'bg-green-100 dark:bg-green-900/30'
                    }`}>
                      {activity.type === 'listing' ? (
                        <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <Users className="w-4 h-4 text-green-600 dark:text-green-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTimeAgo(activity.time)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trending Categories */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Trending Asset Categories
            </CardTitle>
            <CardDescription>
              Usage trends over the past 30 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryTrends.map((trend, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: trend.color }}
                    />
                    <span className="font-medium">{trend.category}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">
                      {trend.usage.toLocaleString()} uses
                    </span>
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                      trend.change > 0 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {trend.change > 0 ? '↑' : '↓'} {Math.abs(trend.change)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
              <p className="text-sm font-medium text-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Key Insight
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Abstract 3D icons are up 25% in usage this month, making them the fastest-growing category.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Trending Colors */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" />
                Trending Color Palettes
              </CardTitle>
              <CardDescription>
                Most popular colors in generated assets
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {colorTrends.map((color, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-lg border-2 border-border shadow-sm" 
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <p className="font-medium text-sm">{color.color}</p>
                        <p className="text-xs text-muted-foreground">{color.hex}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{color.usage}%</p>
                      <p className="text-xs text-muted-foreground">
                        {color.trend === 'up' ? '↑ Rising' : color.trend === 'down' ? '↓ Falling' : '→ Stable'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Design Style Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Popular Design Styles
              </CardTitle>
              <CardDescription>
                Current design style preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {styleTrends.map((style, index) => (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{style.style}</span>
                      <span className="text-sm font-medium text-primary">{style.percentage}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2 mb-1">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all" 
                        style={{ width: `${style.percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">{style.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Rated Assets */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              Top Rated Assets
            </CardTitle>
            <CardDescription>
              Highest quality assets based on AI scoring and user engagement
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topAssets.map((asset, index) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold">
                      #{index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{asset.name}</p>
                      <p className="text-sm text-muted-foreground">{asset.quality}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl font-bold text-primary">{asset.score}</span>
                      <span className="text-sm text-muted-foreground">/10</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {asset.downloads.toLocaleString()} downloads
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">Quality Scoring Factors:</p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Symmetry and balance</li>
                <li>• Color harmony and contrast</li>
                <li>• Visual clarity and sharpness</li>
                <li>• User engagement metrics</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Personalized Recommendations</CardTitle>
            <CardDescription>
              Based on current trends and your usage patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  💡 Try Abstract 3D Icons
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  This category is trending up 25% - perfect time to create similar assets
                </p>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-800">
                <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
                  🎨 Use Vibrant Purple
                </p>
                <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                  Most popular color this month - increases engagement by 35%
                </p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  ✨ Apply Glassmorphism Style
                </p>
                <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                  42% of top-rated assets use this style - modern and appealing
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;
