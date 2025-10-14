import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import DatasetDetail from "./pages/DatasetDetail";
import Analytics from "./pages/Analytics";
import AvailableAssets from "./pages/AvailableAssets";
import Marketplace from "./pages/Marketplace";
import SellAsset from "./pages/SellAsset";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import DownloadedAssets from "./pages/DownloadedAssets";
import "./App.css";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/available-assets" element={<AvailableAssets />} />
            <Route path="/datasets/:name" element={<DatasetDetail />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/sell" element={<SellAsset />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/downloads" element={<DownloadedAssets />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
