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
        "group relative w-full p-6 rounded-2xl transition-all duration-500 hover:scale-105 hover:-translate-y-2",
        "bg-gradient-to-br shadow-card hover:shadow-2xl",
        occasion.gradient,
        "animate-fade-up"
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      {/* Shine effect */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      </div>

      {/* Content */}
      <div className="relative flex flex-col items-center text-white">
        <span className="text-4xl mb-3 group-hover:scale-125 group-hover:rotate-12 transition-transform duration-300">
          {occasion.icon}
        </span>
        <h3 className="text-lg font-display font-semibold mb-1 group-hover:scale-110 transition-transform duration-300">
          {occasion.name}
        </h3>
        <p className="text-sm opacity-90 text-center">
          {occasion.description}
        </p>
      </div>

      {/* Decorative corner */}
      <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-white/30 rounded-tr-lg opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-white/30 rounded-bl-lg opacity-0 group-hover:opacity-100 transition-opacity" />
      
      {/* Arrow indicator */}
      <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </div>
    </button>
  );
};

export default OccasionCard;
