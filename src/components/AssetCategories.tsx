import { Button } from "@/components/ui/button";
import { 
  User, 
  Mountain, 
  Square, 
  Sword, 
  Image, 
  Sparkles 
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const categories: Category[] = [
  {
    id: "characters",
    name: "Characters",
    description: "Heroes, NPCs, creatures",
    icon: <User className="w-6 h-6" />,
    color: "bg-purple-500/20"
  },
  {
    id: "environments", 
    name: "Environments",
    description: "Backgrounds, landscapes",
    icon: <Mountain className="w-6 h-6" />,
    color: "bg-blue-500/20"
  },
  {
    id: "ui",
    name: "UI Elements", 
    description: "Buttons, icons, panels",
    icon: <Square className="w-6 h-6" />,
    color: "bg-green-500/20"
  },
  {
    id: "props",
    name: "Props & Objects",
    description: "Items, weapons, furniture", 
    icon: <Sword className="w-6 h-6" />,
    color: "bg-orange-500/20"
  },
  {
    id: "textures",
    name: "Textures",
    description: "Materials, patterns, surfaces",
    icon: <Image className="w-6 h-6" />,
    color: "bg-pink-500/20"
  },
  {
    id: "vfx",
    name: "Particles & VFX", 
    description: "Effects, particles, magic",
    icon: <Sparkles className="w-6 h-6" />,
    color: "bg-cyan-500/20"
  }
];

interface AssetCategoriesProps {
  selectedCategory: string;
  onCategorySelect: (categoryId: string) => void;
}

const AssetCategories = ({ selectedCategory, onCategorySelect }: AssetCategoriesProps) => {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">Asset Categories</h2>
      <div className="space-y-2">
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? "hero" : "category"}
            className="w-full justify-start p-4 h-auto"
            onClick={() => onCategorySelect(category.id)}
          >
            <div className={`p-2 rounded-lg ${category.color} mr-3`}>
              {category.icon}
            </div>
            <div className="text-left">
              <div className="font-medium">{category.name}</div>
              <div className="text-sm opacity-80">{category.description}</div>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
};

export default AssetCategories;