import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, ChevronLeft, ChevronRight, TrendingUp, Eye } from "lucide-react";
import { API_BASE } from "@/lib/utils";

interface Asset {
  id: string;
  prompt: string;
  category: string;
  style: string;
  dimensions: string;
  file_url: string;
  file_size: number;
  display_name?: string;
  tags: string[];
  is_generated: boolean;
  is_dataset: boolean;
  created_at: string;
  generation_time?: number;
  model_used?: string;
  quality_score?: number;
  download_count: number;
}

interface PaginatedResponse {
  total: number;
  items: Asset[];
  offset: number;
  limit: number;
  categories: string[];
  filtered: boolean;
}

const MongoDBAssets = () => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(50);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [useMongoAPI, setUseMongoAPI] = useState(true);

  useEffect(() => {
    fetchAssets();
  }, [offset, selectedCategory, searchQuery]);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Build query parameters
      const params = new URLSearchParams({
        offset: offset.toString(),
        limit: limit.toString(),
      });
      
      if (selectedCategory) {
        params.append('category', selectedCategory);
      }
      
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      // Use MongoDB API (v2) if enabled
      const endpoint = useMongoAPI 
        ? `${API_BASE}/api/v2/assets?${params}`
        : `${API_BASE}/available-assets/paginated?${params}`;
      
      const response = await fetch(endpoint);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: PaginatedResponse = await response.json();
      setAssets(data.items);
      setTotal(data.total);
      setCategories(data.categories);
      
    } catch (error) {
      console.error('Failed to fetch assets:', error);
      setError('Failed to load assets. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (asset: Asset) => {
    try {
      // Download the file
      const link = document.createElement('a');
      link.href = asset.file_url;
      link.download = asset.display_name || asset.prompt;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Track download if using MongoDB API
      if (useMongoAPI) {
        const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
        const currentUser = isLoggedIn ? JSON.parse(localStorage.getItem("currentUser") || "{}") : null;
        
        const userId = currentUser?.id;
        const trackUrl = userId 
          ? `${API_BASE}/api/v2/assets/${asset.id}/download?user_id=${userId}`
          : `${API_BASE}/api/v2/assets/${asset.id}/download`;
        
        await fetch(trackUrl, { method: 'POST' });
      }
      
      // Update local download count
      setAssets(prev => prev.map(a => 
        a.id === asset.id 
          ? { ...a, download_count: a.download_count + 1 }
          : a
      ));
      
    } catch (error) {
      console.error('Download failed:', error);
    }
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
        <div className="text-lg font-medium">Loading assets from MongoDB...</div>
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
          <div className="flex justify-between items-center">
            <CardTitle>Available Assets (MongoDB)</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">
                {useMongoAPI ? "MongoDB API" : "Legacy API"}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUseMongoAPI(!useMongoAPI)}
              >
                Switch API
              </Button>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-4">
            <p className="text-sm text-gray-600">
              {total.toLocaleString()} total assets • Page {currentPage} of {totalPages}
            </p>
            
            <div className="flex flex-wrap items-center gap-2">
              {/* Search */}
              <input
                type="text"
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setOffset(0);
                }}
                className="px-3 py-1 text-sm border rounded"
              />
              
              {/* Category Filter */}
              {categories.length > 0 && (
                <>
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
                </>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {assets.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No assets found matching your criteria.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {assets.map((asset) => (
                  <div key={asset.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="aspect-square mb-3 bg-gray-100 rounded-lg overflow-hidden">
                      <img 
                        src={asset.file_url} 
                        alt={asset.display_name || asset.prompt}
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
                      <h3 className="font-medium text-sm truncate" title={asset.display_name || asset.prompt}>
                        {asset.display_name || asset.prompt}
                      </h3>
                      
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500">{asset.category}</span>
                        <span className="text-gray-400">{asset.style}</span>
                      </div>
                      
                      {/* Tags */}
                      {asset.tags && asset.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {asset.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      {/* Stats */}
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Download className="w-3 h-3" />
                          {asset.download_count}
                        </span>
                        {asset.quality_score && (
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            {(asset.quality_score * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={() => handleDownload(asset)}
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

export default MongoDBAssets;
