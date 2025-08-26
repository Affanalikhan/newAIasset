import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import { API_BASE } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const DatasetDetail = () => {
  const { name } = useParams<{ name: string }>();
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const datasets = await fetch(`${API_BASE}/datasets`).then((r) => r.json());
        const ds = (datasets || []).find((d: any) => d.name === name);
        setImages((ds?.files || []) as string[]);
      } catch (e) {
        setError("Failed to load dataset");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [name]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">{name}</h1>
          <Button asChild variant="ghost" size="sm">
            <Link to="/datasets">Back</Link>
          </Button>
        </div>
        {loading ? (
          <div>Loading…</div>
        ) : error ? (
          <div className="text-destructive">{error}</div>
        ) : images.length === 0 ? (
          <div className="text-muted-foreground">No images in this dataset.</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {images.map((src) => (
              <a key={src} href={src} download>
                <img src={src} className="w-full h-24 object-cover rounded-md border border-border/50" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DatasetDetail;


