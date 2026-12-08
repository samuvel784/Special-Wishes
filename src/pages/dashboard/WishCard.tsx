import { Button } from "@/components/ui/button";
import { Calendar, Check, Clock, Copy, ExternalLink, Eye, MoreVertical, Pencil, Share2, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { Greeting } from "./types";

export function WishCard({ 
  greeting, 
  index,
  getOccasionIcon,
  getStatus,
  isExpired,
  handleCopyLink,
  handlePreview,
  handleDeleteClick,
  handleShareClick,
  handleEditClick,
  copiedId,
  selectedIds,
  bulkMode,
  onSelectOne
}: { 
  greeting: Greeting;
  index: number;
  getOccasionIcon: (id: string) => string;
  getStatus: (g: Greeting) => string;
  isExpired: (d: string | null) => boolean;
  handleCopyLink: (g: Greeting) => void;
  handlePreview: (g: Greeting) => void;
  handleDeleteClick: (g: Greeting) => void;
  handleShareClick: (g: Greeting) => void;
  handleEditClick: (g: Greeting) => void;
  copiedId: string | null;
  selectedIds: Set<string>;
  bulkMode: boolean;
  onSelectOne: (id: string) => void;
}) {
  const status = getStatus(greeting);
  const isActive = status === "active";
  const isSelected = selectedIds.has(greeting.id);

  return (
    <div 
      className="bg-white/70 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-slate-200/30 dark:border-white/10 hover:border-slate-300/50 dark:hover:border-white/20 hover:shadow-lg transition-all duration-300 animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Bulk Select Checkbox */}
        {bulkMode && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onSelectOne(greeting.id)}
            className="w-5 h-5"
          />
        )}

        {/* Icon & Info */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-coral/20 flex items-center justify-center text-2xl shrink-0">
            {getOccasionIcon(greeting.occasion)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground truncate">{greeting.title}</h3>
            <p className="text-sm text-muted-foreground">
              To: {greeting.recipient_name}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(new Date(greeting.created_at), "MMM d, yyyy")}
              </span>
              {greeting.expires_at && (
                <span className={cn(
                  "flex items-center gap-1",
                  isActive ? "text-green-600" : "text-red-600"
                )}>
                  <Clock className="w-3 h-3" />
                  {isActive ? "Expires" : "Expired"}: {format(new Date(greeting.expires_at), "MMM d, yyyy")}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {greeting.views_count} views
              </span>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-3">
          <span className={cn(
            "px-3 py-1 rounded-full text-xs font-medium",
            isActive 
              ? "bg-green-500/10 text-green-600 border border-green-500/20" 
              : "bg-red-500/10 text-red-600 border border-red-500/20"
          )}>
            {isActive ? "Active" : "Expired"}
          </span>

          {/* Actions */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleShareClick(greeting)}
              title="Share (QR Code)"
              aria-label="Share (QR Code)"
            >
              <Share2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleCopyLink(greeting)}
              title="Copy Link"
              aria-label="Copy Link"
            >
              {copiedId === greeting.id ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handlePreview(greeting)}
              title="Preview"
              aria-label="Preview"
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
            {/* Edit Button - Only for active greetings */}
            {isActive && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleEditClick(greeting)}
                title="Edit"
                aria-label="Edit"
              >
                <Pencil className="w-4 h-4" />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="More actions">
                  <MoreVertical className="w-4 h-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isActive && (
                  <DropdownMenuItem 
                    onClick={() => handleEditClick(greeting)}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem 
                  className="text-red-600"
                  onClick={() => handleDeleteClick(greeting)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}
