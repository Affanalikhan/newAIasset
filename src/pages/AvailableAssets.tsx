import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Download, Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { API_BASE } from "@/lib/utils";
import { toast } from "sonner";
import Header from "@/components/Header";

interface Asset {
  file: string;
  filename: string;
  display_name: string;
  category: string;
  size: string;
}

interface AssetsResponse {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  items: Asset[];
}

const AvailableAssets = () => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");

  useEffect(() => {
    fetchAssets();
  }, [page, searchQuery]);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
      });
      
      if (searchQuery) {
        params.append("search", searchQuery);
      }
      
      const response = await fetch(`${API_BASE}/available-assets?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: AssetsResponse = await response.json();
      setAssets(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (error) {
      console.error("Failed to fetch assets:", error);
      toast.error("Failed to load assets. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setSearchQuery(searchInput);
    setPage(1); // Reset to first page on new search
  };

  const handleDownload = (asset: Asset) => {
    const link = document.createElement("a");
    link.href = asset.file;
    link.download = asset.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloading ${asset.display_name}`);
  };

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-6 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Available Assets</CardTitle>
            <p className="text-muted-foreground mt-2">
              Browse and download from 2,000 curated images from Pokemon and Archive collections
            </p>
            
            {/* Search Bar */}
            <div className="flex gap-2 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by name..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
              <Button onClick={handleSearch}>
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
              {searchQuery && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchInput("");
                    setPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
            
            {/* Stats */}
            <div className="flex justify-between items-center mt-4 text-sm text-muted-foreground">
              <span>
                {searchQuery ? `Found ${total} results` : `${total} total assets`}
              </span>
              <span>
                Page {page} of {totalPages}
              </span>
            </div>
          </CardHeader>
          
          <CardContent>
            {loading ? (
              <div className="flex flex-col justify-center items-center py-16 space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-lg font-medium">Loading assets...</p>
              </div>
            ) : assets.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-lg text-muted-foreground">
                  {searchQuery ? "No assets found matching your search." : "No assets available."}
                </p>
              </div>
            ) : (
              <>
                {/* Assets Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {assets.map((asset, index) => (
                    <Card key={`${asset.file}-${index}`} className="overflow-hidden hover:shadow-lg transition-shadow">
                      <div className="aspect-square bg-secondary/20 overflow-hidden">
                        <img
                          src={asset.file}
                          alt={asset.display_name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.style.display = "none";
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = '<div class="w-full h-full flex items-center justify-center text-muted-foreground text-sm">Preview unavailable</div>';
                            }
                          }}
                        />
                      </div>
                      
                      <CardContent className="p-3 space-y-2">
                        <h3 className="font-medium text-sm truncate" title={asset.display_name}>
                          {asset.display_name}
                        </h3>
                        
                        <div className="flex justify-between items-center text-xs text-muted-foreground">
                          <span className="px-2 py-1 bg-primary/10 rounded-full">
                            {asset.category}
                          </span>
                          <span>{asset.size}</span>
                        </div>
                        
                        <Button
                          size="sm"
                          className="w-full"
                          onClick={() => handleDownload(asset)}
                        >
                          <Download className="w-3 h-3 mr-2" />
                          Download
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {/* Pagination */}
                <div className="flex justify-center items-center gap-2 mt-8 pt-6 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(1)}
                    disabled={page === 1}
                  >
                    First
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  
                  {/* Page Numbers */}
                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (page <= 3) {
                        pageNum = i + 1;
                      } else if (page >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = page - 2 + i;
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(pageNum)}
                          className="min-w-[40px]"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(page + 1)}
                    disabled={page === totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(totalPages)}
                    disabled={page === totalPages}
                  >
                    Last
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AvailableAssets;
