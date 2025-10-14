import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, Users, ShoppingCart, Download, TrendingUp, 
  DollarSign, Eye, Heart, Package, LogOut, BarChart3 
} from "lucide-react";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAssets: 0,
    totalDownloads: 0,
    totalListings: 0,
    totalRevenue: 0,
    adminRevenue: 0,
    totalTransactions: 0,
    totalViews: 0,
    totalLikes: 0,
  });
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [topAssets, setTopAssets] = useState<any[]>([]);
  const [recentListings, setRecentListings] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  useEffect(() => {
    // Check admin authentication
    const adminStatus = localStorage.getItem("isAdmin") === "true";
    if (!adminStatus) {
      navigate("/admin/login");
      return;
    }
    setIsAdmin(true);

    // Load dashboard data
    loadDashboardData();
  }, [navigate]);

  const loadDashboardData = () => {
    // Get all users (simulated - in production, fetch from backend)
    const allUsers: any[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("downloads_")) {
        allUsers.push({ id: key.replace("downloads_", ""), type: "user" });
      }
    }

    // Get marketplace data
    const marketplaceAssets = JSON.parse(localStorage.getItem("marketplaceAssets") || "[]");
    
    // Get transactions
    const transactions = JSON.parse(localStorage.getItem("transactions") || "[]");
    
    // Get admin revenue (1% commission)
    const adminRevenue = parseFloat(localStorage.getItem("adminRevenue") || "0");
    
    // Calculate stats
    const totalDownloads = allUsers.reduce((sum, user) => {
      const downloads = JSON.parse(localStorage.getItem(`downloads_${user.id}`) || "[]");
      return sum + downloads.length;
    }, 0);

    const totalRevenue = transactions.reduce((sum: number, txn: any) => sum + (txn.totalPrice || 0), 0);
    const totalViews = marketplaceAssets.reduce((sum: number, asset: any) => sum + (asset.views || 0), 0);
    const totalLikes = marketplaceAssets.reduce((sum: number, asset: any) => sum + (asset.likes || 0), 0);

    setStats({
      totalUsers: allUsers.length,
      totalAssets: marketplaceAssets.length,
      totalDownloads,
      totalListings: marketplaceAssets.length,
      totalRevenue,
      adminRevenue,
      totalTransactions: transactions.length,
      totalViews,
      totalLikes,
    });

    // Get recent listings
    const sortedListings = [...marketplaceAssets].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setRecentListings(sortedListings.slice(0, 5));

    // Get top assets by views
    const topByViews = [...marketplaceAssets].sort((a, b) => (b.views || 0) - (a.views || 0));
    setTopAssets(topByViews.slice(0, 5));

    // Get recent transactions
    const sortedTransactions = [...transactions].sort((a, b) => 
      new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime()
    );
    setRecentTransactions(sortedTransactions.slice(0, 5));
  };

  const handleLogout = () => {
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("adminUser");
    navigate("/admin/login");
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">System Overview & Management</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate("/")}>
              View Site
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-10">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                  <p className="text-3xl font-bold">{stats.totalUsers}</p>
                  <p className="text-xs text-green-600 mt-1">↑ Active</p>
                </div>
                <Users className="w-12 h-12 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Marketplace Assets</p>
                  <p className="text-3xl font-bold">{stats.totalListings}</p>
                  <p className="text-xs text-blue-600 mt-1">Listed</p>
                </div>
                <ShoppingCart className="w-12 h-12 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Downloads</p>
                  <p className="text-3xl font-bold">{stats.totalDownloads}</p>
                  <p className="text-xs text-purple-600 mt-1">All time</p>
                </div>
                <Download className="w-12 h-12 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Sales</p>
                  <p className="text-3xl font-bold">${stats.totalRevenue.toFixed(2)}</p>
                  <p className="text-xs text-blue-600 mt-1">{stats.totalTransactions} transactions</p>
                </div>
                <DollarSign className="w-12 h-12 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Revenue & Engagement Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-green-200 dark:border-green-800">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Admin Revenue (1%)</p>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                    ${stats.adminRevenue.toFixed(2)}
                  </p>
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">Commission earned</p>
                </div>
                <DollarSign className="w-10 h-10 text-green-600 dark:text-green-400 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Views</p>
                  <p className="text-2xl font-bold">{stats.totalViews.toLocaleString()}</p>
                </div>
                <Eye className="w-8 h-8 text-blue-500 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Likes</p>
                  <p className="text-2xl font-bold">{stats.totalLikes}</p>
                </div>
                <Heart className="w-8 h-8 text-red-500 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Engagement</p>
                  <p className="text-2xl font-bold">
                    {stats.totalListings > 0 
                      ? ((stats.totalViews + stats.totalLikes) / stats.totalListings).toFixed(1)
                      : 0}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500 opacity-30" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Assets */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Top Performing Assets
              </CardTitle>
              <CardDescription>Most viewed assets on the marketplace</CardDescription>
            </CardHeader>
            <CardContent>
              {topAssets.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No assets yet
                </p>
              ) : (
                <div className="space-y-3">
                  {topAssets.map((asset, index) => (
                    <div key={asset.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                          #{index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{asset.title}</p>
                          <p className="text-xs text-muted-foreground">by {asset.seller}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{asset.views} views</p>
                        <p className="text-xs text-muted-foreground">{asset.likes} likes</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Listings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                Recent Marketplace Listings
              </CardTitle>
              <CardDescription>Latest assets added to marketplace</CardDescription>
            </CardHeader>
            <CardContent>
              {recentListings.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No listings yet
                </p>
              ) : (
                <div className="space-y-3">
                  {recentListings.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">{listing.title}</p>
                        <p className="text-xs text-muted-foreground">
                          by {listing.seller} • {new Date(listing.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="secondary">${listing.price}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage your platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/marketplace")}>
                <ShoppingCart className="w-6 h-6" />
                <span className="text-sm">View Marketplace</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/analytics")}>
                <BarChart3 className="w-6 h-6" />
                <span className="text-sm">View Analytics</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/datasets")}>
                <Package className="w-6 h-6" />
                <span className="text-sm">View Assets</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate("/")}>
                <Users className="w-6 h-6" />
                <span className="text-sm">View Site</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
