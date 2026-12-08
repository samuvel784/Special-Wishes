import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FilterButton({ 
  active, 
  onClick, 
  label, 
  color = "text-foreground" 
}: { 
  active: boolean; 
  onClick: () => void; 
  label: string;
  color?: string;
}) {
  return (
    <Button
      variant={active ? "default" : "outline"}
      size="sm"
      onClick={onClick}
      className={cn(
        active && "bg-gradient-to-r from-primary to-coral",
        color && !active && "text-muted-foreground"
      )}
    >
      {label}
    </Button>
  );
}

// Wish Card Component
