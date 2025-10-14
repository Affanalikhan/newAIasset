import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, DollarSign, Tag, Image as ImageIcon, Lock, CreditCard, Smartphone, Wallet, FileType } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const SellAsset = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userAssets, setUserAssets] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    selectedAsset: "",
    title: "",
    description: "",
    price: "",
    category: "",
    tags: "",
    paymentMethods: [] as string[],
    assetFormats: [] as string[],
  });

  const categories = ["Characters", "Environments", "UI Elements", "Icons", "Textures", "3D Models"];
  
  const paymentMethodOptions = [
    { value: "card", label: "Credit/Debit Card", icon: CreditCard },
    { value: "paypal", label: "PayPal", icon: Wallet },
    { value: "upi", label: "UPI", icon: Smartphone },
  ];
  
  const assetFormatOptions = [
    { value: "png", label: "PNG" },
    { value: "jpg", label: "JPG/JPEG" },
    { value: "svg", label: "SVG" },
    { value: "psd", label: "PSD (Photoshop)" },
    { value: "ai", label: "AI (Illustrator)" },
    { value: "gif", label: "GIF" },
    { value: "webp", label: "WebP" },
  ];

  useEffect(() => {
    // Check login status
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(loggedIn);
    
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    const user = localStorage.getItem("currentUser");
    if (user) {
      const userData = JSON.parse(user);
      setCurrentUser(userData);
      
      // Load user's downloaded assets
      const downloads = JSON.parse(localStorage.getItem(`downloads_${userData.id}`) || "[]");
      setUserAssets(downloads);
    }
  }, [navigate]);

  const togglePaymentMethod = (method: string) => {
    setFormData(prev => ({
      ...prev,
      paymentMethods: prev.paymentMethods.includes(method)
        ? prev.paymentMethods.filter(m => m !== method)
        : [...prev.paymentMethods, method]
    }));
  };
  
  const toggleAssetFormat = (format: string) => {
    setFormData(prev => ({
      ...prev,
      assetFormats: prev.assetFormats.includes(format)
        ? prev.assetFormats.filter(f => f !== format)
        : [...prev.assetFormats, format]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.selectedAsset || !formData.title || !formData.description || !formData.price || !formData.category) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }
    
    if (formData.paymentMethods.length === 0) {
      toast({
        title: "Payment Method Required",
        description: "Please select at least one payment method",
        variant: "destructive"
      });
      return;
    }
    
    if (formData.assetFormats.length === 0) {
      toast({
        title: "Asset Format Required",
        description: "Please select at least one asset format",
        variant: "destructive"
      });
      return;
    }

    // Validate price range
    const price = parseFloat(formData.price);
    if (price < 1 || price > 5) {
      toast({
        title: "Invalid Price",
        description: "Price must be between $1.00 and $5.00",
        variant: "destructive"
      });
      return;
    }

    const selectedAsset = userAssets.find(a => a.id === formData.selectedAsset);
    if (!selectedAsset) {
      toast({
        title: "Error",
        description: "Selected asset not found",
        variant: "destructive"
      });
      return;
    }

    // Create marketplace listing
    const marketplaceAsset = {
      id: `${Date.now()}_${Math.random()}`,
      title: formData.title,
      description: formData.description,
      price: parseFloat(formData.price),
      imageUrl: selectedAsset.file,
      seller: currentUser.username,
      sellerId: currentUser.id,
      category: formData.category,
      tags: formData.tags.split(",").map(t => t.trim()).filter(t => t),
      paymentMethods: formData.paymentMethods,
      assetFormats: formData.assetFormats,
      likes: 0,
      views: 0,
      createdAt: new Date().toISOString()
    };

    // Add to marketplace
    const marketplace = JSON.parse(localStorage.getItem("marketplaceAssets") || "[]");
    marketplace.push(marketplaceAsset);
    localStorage.setItem("marketplaceAssets", JSON.stringify(marketplace));

    // Add to user's listings
    const userListings = JSON.parse(localStorage.getItem(`listings_${currentUser.id}`) || "[]");
    userListings.push(marketplaceAsset);
    localStorage.setItem(`listings_${currentUser.id}`, JSON.stringify(userListings));

    toast({
      title: "Success!",
      description: "Your asset has been listed on the marketplace",
    });

    navigate("/marketplace");
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Lock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg mb-4">Please log in to sell assets</p>
            <Button onClick={() => navigate("/login")}>Log In</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-6 py-10 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Upload className="w-8 h-8 text-primary" />
            List Your Asset
          </h1>
          <p className="text-muted-foreground">
            Sell your generated or downloaded assets on the marketplace
          </p>
        </div>

        {userAssets.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <ImageIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No Assets Available</h3>
              <p className="text-muted-foreground mb-4">
                You need to download some assets first before you can sell them
              </p>
              <Button onClick={() => navigate("/available-assets")}>
                Browse Available Assets
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Asset Details</CardTitle>
              <CardDescription>
                Fill in the information about your asset
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Select Asset */}
                <div className="space-y-2">
                  <Label htmlFor="asset">Select Asset *</Label>
                  <Select
                    value={formData.selectedAsset}
                    onValueChange={(value) => setFormData({ ...formData, selectedAsset: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an asset to sell" />
                    </SelectTrigger>
                    <SelectContent>
                      {userAssets.map((asset) => (
                        <SelectItem key={asset.id} value={asset.id}>
                          {asset.display_name || asset.filename}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    You have {userAssets.length} asset(s) available to sell
                  </p>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Futuristic UI Kit"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your asset, what it includes, and how it can be used..."
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                {/* Price */}
                <div className="space-y-2">
                  <Label htmlFor="price">Price (USD) *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="1"
                      max="5"
                      placeholder="2.99"
                      className="pl-10"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Price must be between $1.00 and $5.00
                  </p>
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags (Optional)</Label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="tags"
                      placeholder="ui, modern, minimalist (comma separated)"
                      className="pl-10"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Add tags to help buyers find your asset
                  </p>
                </div>

                {/* Payment Methods */}
                <div className="space-y-3">
                  <Label>Payment Methods *</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {paymentMethodOptions.map((method) => {
                      const Icon = method.icon;
                      const isSelected = formData.paymentMethods.includes(method.value);
                      return (
                        <button
                          key={method.value}
                          type="button"
                          onClick={() => togglePaymentMethod(method.value)}
                          className={`p-4 border-2 rounded-lg transition-all ${
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex flex-col items-center gap-2">
                            <Icon className={`w-6 h-6 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                            <span className={`text-sm font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                              {method.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Select payment methods you accept ({formData.paymentMethods.length} selected)
                  </p>
                </div>

                {/* Asset Formats */}
                <div className="space-y-3">
                  <Label>Asset Formats *</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {assetFormatOptions.map((format) => {
                      const isSelected = formData.assetFormats.includes(format.value);
                      return (
                        <button
                          key={format.value}
                          type="button"
                          onClick={() => toggleAssetFormat(format.value)}
                          className={`p-3 border-2 rounded-lg transition-all text-sm font-medium ${
                            isSelected
                              ? "border-primary bg-primary/5 text-primary"
                              : "border-border hover:border-primary/50 text-foreground"
                          }`}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <FileType className="w-4 h-4" />
                            {format.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Select formats included with this asset ({formData.assetFormats.length} selected)
                  </p>
                </div>

                {/* Preview */}
                {formData.selectedAsset && (
                  <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
                    <p className="text-sm font-medium">Asset Preview</p>
                    <div className="aspect-square bg-background rounded-lg overflow-hidden">
                      <img
                        src={userAssets.find(a => a.id === formData.selectedAsset)?.file}
                        alt={userAssets.find(a => a.id === formData.selectedAsset)?.display_name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.innerHTML = '<div class="w-full h-full flex items-center justify-center"><div class="text-center"><svg class="w-12 h-12 mx-auto mb-2 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg><p class="text-sm text-muted-foreground">Image preview unavailable</p></div></div>';
                          }
                        }}
                      />
                    </div>
                    
                    {/* Listing Summary */}
                    {(formData.title || formData.price || formData.paymentMethods.length > 0 || formData.assetFormats.length > 0) && (
                      <div className="pt-3 border-t space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">Listing Summary</p>
                        {formData.title && (
                          <p className="text-sm"><span className="font-medium">Title:</span> {formData.title}</p>
                        )}
                        {formData.price && (
                          <p className="text-sm"><span className="font-medium">Price:</span> ${formData.price}</p>
                        )}
                        {formData.paymentMethods.length > 0 && (
                          <p className="text-sm">
                            <span className="font-medium">Payment:</span>{" "}
                            {formData.paymentMethods.map(m => 
                              paymentMethodOptions.find(p => p.value === m)?.label
                            ).join(", ")}
                          </p>
                        )}
                        {formData.assetFormats.length > 0 && (
                          <p className="text-sm">
                            <span className="font-medium">Formats:</span>{" "}
                            {formData.assetFormats.map(f => 
                              assetFormatOptions.find(a => a.value === f)?.label
                            ).join(", ")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Submit */}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate("/marketplace")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    <Upload className="w-4 h-4 mr-2" />
                    List Asset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Tips */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Tips for Selling</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <p className="text-sm font-medium text-primary mb-1">💰 Pricing Guidelines</p>
              <p className="text-xs text-muted-foreground">
                All assets must be priced between <strong>$1.00 - $5.00</strong> to keep the marketplace affordable and accessible.
              </p>
              <div className="mt-2 text-xs text-muted-foreground">
                <p>• Single assets: $1.00 - $2.00</p>
                <p>• Small packs (5-10 items): $2.00 - $3.50</p>
                <p>• Large packs (10+ items): $3.50 - $5.00</p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Write a clear, descriptive title that highlights the main feature</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Provide detailed description including what's included and use cases</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Price fairly within the $1-$5 range based on asset complexity</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Use relevant tags to improve discoverability</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>High-quality assets with good descriptions sell better</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SellAsset;
