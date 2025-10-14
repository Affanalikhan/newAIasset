import Header from "@/components/Header";
import AvailableAssets from "@/components/AvailableAssets";

const Datasets = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto py-8">
        <AvailableAssets />
      </main>
    </div>
  );
};

export default Datasets;
