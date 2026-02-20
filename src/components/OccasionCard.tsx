import { cn } from '@/lib/utils';
import { Occasion } from '@/types/greeting';

interface OccasionCardProps {
  occasion: Occasion;
  onClick: () => void;
  index: number;
}

const OccasionCard = ({ occasion, onClick, index }: OccasionCardProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative w-full p-6 rounded-2xl transition-all duration-500 hover:scale-105",
        "bg-gradient-to-br shadow-card hover:shadow-xl",
        occasion.gradient,
        "animate-fade-up"
      )}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Shine effect */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      </div>

      {/* Content */}
      <div className="relative flex flex-col items-center text-white">
        <span className="text-4xl mb-3 group-hover:scale-125 transition-transform duration-300">
          {occasion.icon}
        </span>
        <h3 className="text-lg font-display font-semibold mb-1">
          {occasion.name}
        </h3>
        <p className="text-sm opacity-90 text-center">
          {occasion.description}
        </p>
      </div>

      {/* Decorative corner */}
      <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-white/30 rounded-tr-lg opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-white/30 rounded-bl-lg opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
};

export default OccasionCard;
