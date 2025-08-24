import { Badge } from "@/components/ui/badge";

const engines = [
  { name: "Unity", color: "bg-blue-500/20 text-blue-300" },
  { name: "Unreal Engine", color: "bg-purple-500/20 text-purple-300" },
  { name: "Godot", color: "bg-green-500/20 text-green-300" },
  { name: "Spine", color: "bg-orange-500/20 text-orange-300" },
  { name: "CryEngine", color: "bg-red-500/20 text-red-300" },
  { name: "Blender", color: "bg-cyan-500/20 text-cyan-300" }
];

const EngineCompatibility = () => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-6">
      {engines.map((engine) => (
        <Badge 
          key={engine.name} 
          variant="outline" 
          className={`${engine.color} border-0 px-3 py-1`}
        >
          {engine.name}
        </Badge>
      ))}
    </div>
  );
};

export default EngineCompatibility;