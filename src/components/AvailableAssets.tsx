import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, ChevronLeft, ChevronRight } from "lucide-react";
import { API_BASE } from "@/lib/utils";

interface Asset {
  file: string;
  filename: string;
  display_name: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  size?: string;
}

interface AssetResponse {
  total: number;
  items: Asset[];
  offset: number;
  limit: number;
  categories: string[];
  filtered: boolean;
}

const AvailableAssets = () => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(100); // Show 100 assets per page
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  useEffect(() => {
    fetchAssets();
  }, [offset, selectedCategory]);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if backend is available
      const isBackendAvailable = API_BASE.includes('localhost') || API_BASE.includes('127.0.0.1');
      
      if (!isBackendAvailable) {
        // Use mock data for deployed version (no backend)
        console.log('Backend not available, using mock data');
        loadMockAssets();
        return;
      }
      
      const params = new URLSearchParams({
        offset: offset.toString(),
        limit: limit.toString(),
      });
      
      if (selectedCategory) {
        params.append('category', selectedCategory);
      }
      
      // Add timeout for slow responses
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      try {
        const response = await fetch(`${API_BASE}/available-assets/paginated?${params}`, {
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data: AssetResponse = await response.json();
        setAssets(data.items);
        setTotal(data.total);
        setCategories(data.categories);
      } catch (fetchError) {
        // If backend fails, use mock data
        console.log('Backend fetch failed, using mock data');
        loadMockAssets();
      }
    } catch (error) {
      console.error('Failed to fetch assets:', error);
      loadMockAssets();
    } finally {
      setLoading(false);
    }
  };

  const loadMockAssets = () => {
    // Fallback: Show message that backend is required for real assets
    setAssets([]);
    setTotal(0);
    setCategories([]);
    setError("Backend server is required to load 2,000 random images from 100,000+ assets (Pokemon + Archive). Please start the backend server with 'npm run dev'.");
  };
  
  const goToNextPage = () => {
    setOffset(prev => prev + limit);
  };
  
  const goToPrevPage = () => {
    setOffset(prev => Math.max(0, prev - limit));
  };
  
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.ceil(total / limit);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center p-8 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <div className="text-lg font-medium">Loading available assets...</div>
        <div className="text-sm text-muted-foreground">
          This may take a moment for large asset collections
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p>{error}</p>
              <Button onClick={fetchAssets} className="mt-4">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>Available Assets</CardTitle>
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600">
              {total.toLocaleString()} total assets • Showing {assets.length} (Page {currentPage} of {totalPages})
            </p>
            
            {categories.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Category:</label>
                <select 
                  value={selectedCategory} 
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setOffset(0);
                  }}
                  className="px-3 py-1 text-sm border rounded"
                >
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {assets.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No assets available at this time.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {assets.map((asset, index) => (
                  <div key={`${asset.file}-${index}`} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="aspect-square mb-3 bg-gray-100 rounded-lg overflow-hidden">
                      <img 
                        src={asset.file} 
                        alt={asset.display_name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.innerHTML = '<div class="w-full h-full flex items-center justify-center text-gray-400 text-sm">Preview not available</div>';
                          }
                        }}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="font-medium text-sm truncate" title={asset.display_name}>
                        {asset.display_name}
                      </h3>
                      
                      <div className="flex justify-between items-center">
                        {asset.category && (
                          <p className="text-xs text-gray-500">
                            {asset.category}
                          </p>
                        )}
                        {asset.size && (
                          <p className="text-xs text-gray-400">
                            {asset.size}
                          </p>
                        )}
                      </div>
                      
                      {asset.subcategory && (
                        <p className="text-xs text-blue-600">
                          {asset.subcategory}
                        </p>
                      )}
                      
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={() => {
                          // Download the file
                          const link = document.createElement('a');
                          link.href = asset.file;
                          link.download = asset.filename;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          
                          // Track download for logged-in users
                          const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
                          if (isLoggedIn) {
                            const currentUser = localStorage.getItem("currentUser");
                            if (currentUser) {
                              const user = JSON.parse(currentUser);
                              const downloadsKey = `downloads_${user.id}`;
                              const existingDownloads = localStorage.getItem(downloadsKey) || "[]";
                              const downloads = JSON.parse(existingDownloads);
                              
                              // Check if already downloaded
                              const alreadyDownloaded = downloads.some((d: any) => d.file === asset.file);
                              if (!alreadyDownloaded) {
                                downloads.push({
                                  id: `${Date.now()}_${Math.random()}`,
                                  ...asset,
                                  downloadedAt: new Date().toISOString()
                                });
                                localStorage.setItem(downloadsKey, JSON.stringify(downloads));
                              }
                            }
                          }
                        }}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pagination Controls */}
              <div className="flex justify-between items-center mt-6 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={goToPrevPage} 
                  disabled={offset === 0}
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>
                
                <span className="text-sm text-gray-600">
                  Page {currentPage} of {totalPages}
                </span>
                
                <Button 
                  variant="outline" 
                  onClick={goToNextPage} 
                  disabled={offset + limit >= total}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AvailableAssets;
