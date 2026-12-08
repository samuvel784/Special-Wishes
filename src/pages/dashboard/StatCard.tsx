import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function StatCard({ icon, label, value, color }: { 
  icon: React.ReactNode; 
  label: string; 
  value: number; 
  color: string;
}) {
  return (
    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-slate-200/30 dark:border-white/10 hover:border-slate-300/50 dark:hover:border-white/20 hover:shadow-lg transition-all duration-300 card-hover">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", color)}>
        {icon}
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

// Filter Button Component
