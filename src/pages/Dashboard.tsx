import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Search, Plus, Eye, Pencil, Trash2, Copy, ExternalLink,
  Gift, Calendar, Clock, TrendingUp, ChevronLeft, ChevronRight,
  MoreVertical, Check, X, Loader2, Home, Sparkles, LogOut, User,
  Share2, Copy as CopyIcon, User as ProfileIcon
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, 
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, DialogContent, DialogDescription, 
  DialogFooter, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { occasions } from "@/types/greeting";
import { cn } from "@/lib/utils";
import ShareModal from "@/components/ShareModal";

type FilterType = "all" | "active" | "expired";
type SortType = "newest" | "oldest";

interface Greeting {
  id: string;
  short_code: string;
  occasion: string;
  title: string;
  recipient_name: string;
  sender_name: string;
  messages: string[] | null;
  images: string[] | null;
  music_url: string | null;
  password: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  user_id: string | null;
  views_count: number;
  last_viewed_at: string | null;
  is_active: boolean;
  share_link: string | null;
}

interface Stats {
  total: number;
  active: number;
  expired: number;
  views: number;
}

const ITEMS_PER_PAGE = 10;

// NavItem Component
function NavItem({ 
  icon, 
  label, 
  active = false, 
  onClick 
}: { 
  icon: React.ReactNode; 
  label: string; 
  active?: boolean; 
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
        active 
          ? "bg-gradient-to-r from-primary/10 to-coral/10 text-primary border border-primary/20" 
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, color }: { 
  icon: React.ReactNode; 
  label: string; 
  value: number; 
  color: string;
}) {
  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-slate-200/30 hover:border-slate-300/50 hover:shadow-lg transition-all duration-300">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", color)}>
        {icon}
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

// Filter Button Component
function FilterButton({ 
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
function WishCard({ 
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
      className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-slate-200/30 hover:border-slate-300/50 hover:shadow-lg transition-all duration-300 animate-fade-up"
      style={{ animationDelay: `${index * 50}ms` }}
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
            >
              <Share2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleCopyLink(greeting)}
              title="Copy Link"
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
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
            {/* Edit Button - Only for active greetings */}
            {isActive && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleEditClick(greeting)}
                title="Edit (100 tokens)"
              >
                <Pencil className="w-4 h-4" />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isActive && (
                  <DropdownMenuItem 
                    onClick={() => handleEditClick(greeting)}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit (100 tokens)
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

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [sort, setSort] = useState<SortType>("newest");
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, expired: 0, views: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [greetingToDelete, setGreetingToDelete] = useState<Greeting | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Share modal state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ url: string; title: string; recipient: string }>({
    url: '',
    title: '',
    recipient: ''
  });

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [greetingToEdit, setGreetingToEdit] = useState<Greeting | null>(null);
  const [userTokens, setUserTokens] = useState<number>(0);
  const [editing, setEditing] = useState(false);
  const [tokenLoading, setTokenLoading] = useState(false);
  
  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);

  // Authenticate user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null);
      if (!data?.user) {
        navigate("/google-auth");
      }
    });
  }, [navigate]);

  // Fetch greetings
  const fetchGreetings = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      const now = new Date().toISOString();
      
      // First get all greetings to filter client-side
      let allQuery = supabase
        .from("greetings")
        .select("*")
        .eq("user_id", user.id);

      if (searchQuery) {
        allQuery = allQuery.or(`title.ilike.%${searchQuery}%,recipient_name.ilike.%${searchQuery}%`);
      }

      const { data: allData, error: allError } = await allQuery;
      
      if (allError) throw allError;

      // Filter client-side
      let filteredData = allData || [];
      
      if (filter === "active") {
        filteredData = filteredData.filter(g => {
          const isActive = g.is_active === true;
          const notExpired = !g.expires_at || new Date(g.expires_at) > new Date(now);
          return isActive && notExpired;
        });
      } else if (filter === "expired") {
        filteredData = filteredData.filter(g => {
          const isInactive = g.is_active === false;
          const isExpired = g.expires_at && new Date(g.expires_at) <= new Date(now);
          return isInactive || isExpired;
        });
      }

      // Set total count
      setTotalCount(filteredData.length);

      // Sort and paginate
      const sortedData = [...filteredData].sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return sort === "newest" ? dateB - dateA : dateA - dateB;
      });

      const paginatedData = sortedData.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      );

      // Calculate stats from allData
      if (allData) {
        const now = new Date();
        const activeCount = allData.filter(g => g.is_active && (!g.expires_at || new Date(g.expires_at) > now)).length;
        const expiredCount = allData.length - activeCount;
        const totalViews = allData.reduce((sum, g) => sum + (g.views_count || 0), 0);
        setStats({
          total: allData.length,
          active: activeCount,
          expired: expiredCount,
          views: totalViews
        });
      }

      setGreetings(paginatedData || []);
    } catch (error) {
      console.error("Error fetching greetings:", error);
      toast.error("Failed to load greetings");
    } finally {
      setLoading(false);
    }
  }, [user, currentPage, filter, sort, searchQuery]);

  useEffect(() => {
    if (user) {
      fetchGreetings();
    }
  }, [user, fetchGreetings]);

  // Reset page when filter/search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchQuery]);

  const getOccasionIcon = (occasionId: string) => {
    const occasion = occasions.find(o => o.id === occasionId);
    return occasion?.icon || "🎁";
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const getStatus = (greeting: Greeting) => {
    if (isExpired(greeting.expires_at)) return "expired";
    return "active";
  };

  const getShareLink = (shortCode: string) => {
    const baseUrl = import.meta.env.PROD && import.meta.env.VITE_APP_URL
      ? import.meta.env.VITE_APP_URL
      : window.location.origin;
    return `${baseUrl}/g/${shortCode}`;
  };

  const handleCopyLink = async (greeting: Greeting) => {
    const link = greeting.share_link || getShareLink(greeting.short_code);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(greeting.id);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handlePreview = (greeting: Greeting) => {
    const link = getShareLink(greeting.short_code);
    window.open(link, "_blank");
  };

  const handleDeleteClick = (greeting: Greeting) => {
    setGreetingToDelete(greeting);
    setDeleteDialogOpen(true);
  };

  const handleShareClick = (greeting: Greeting) => {
    const link = greeting.share_link || getShareLink(greeting.short_code);
    setShareData({
      url: link,
      title: greeting.title,
      recipient: greeting.recipient_name
    });
    setShareModalOpen(true);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === greetings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(greetings.map(g => g.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    
    setDeleting(true);
    try {
      for (const id of selectedIds) {
        await supabase.from("greetings").delete().eq("id", id);
      }
      toast.success(`${selectedIds.size} wishes deleted successfully`);
      setSelectedIds(new Set());
      setBulkMode(false);
      fetchGreetings();
    } catch (error) {
      console.error("Error deleting greetings:", error);
      toast.error("Failed to delete wishes");
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!greetingToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("greetings")
        .delete()
        .eq("id", greetingToDelete.id);

      if (error) throw error;

      toast.success("Greeting deleted successfully");
      setDeleteDialogOpen(false);
      setGreetingToDelete(null);
      fetchGreetings();
    } catch (error) {
      console.error("Error deleting greeting:", error);
      toast.error("Failed to delete greeting");
    } finally {
      setDeleting(false);
    }
  };

  // Fetch user tokens for edit confirmation
  const fetchUserTokens = async () => {
    if (!user) return 0;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("tokens")
        .eq("id", user.id)
        .single();
      return data?.tokens ?? 0;
    } catch {
      return 0;
    }
  };

  // Handle edit click - show confirmation modal
  const handleEditClick = async (greeting: Greeting) => {
    setTokenLoading(true);
    const tokens = await fetchUserTokens();
    setUserTokens(tokens);
    setGreetingToEdit(greeting);
    setEditModalOpen(true);
    setTokenLoading(false);
  };

  // Handle edit confirm - deduct tokens and navigate to edit
  const handleEditConfirm = async () => {
    if (!user || !greetingToEdit) return;

    if (userTokens < 100) {
      toast.error("Insufficient tokens. Please purchase more tokens to edit greetings.");
      setEditModalOpen(false);
      navigate("/premium");
      return;
    }

    setEditing(true);
    try {
      // Deduct 100 tokens using RPC
      const { error: tokenError } = await supabase.rpc("deduct_tokens_secure", {
        p_user_id: user.id,
        p_amount: 100
      });

      if (tokenError) throw tokenError;

      toast.success("100 tokens deducted for editing");
      setEditModalOpen(false);
      // Navigate to edit page
      navigate(`/dashboard/edit/${greetingToEdit.id}`);
    } catch (error) {
      console.error("Error deducting tokens:", error);
      toast.error("Failed to edit greeting. Please try again.");
    } finally {
      setEditing(false);
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-rose-50/30">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-white/80 backdrop-blur-xl border-r border-slate-200/50 hidden lg:flex flex-col z-40">
        {/* Logo */}
        <div className="p-6 border-b border-slate-200/50">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => navigate("/")}
          >
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-coral rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <Gift className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-foreground">Special Wishes</h1>
              <p className="text-xs text-muted-foreground">Dashboard</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          <NavItem icon={<Gift className="w-5 h-5" />} label="My Wishes" active />
          <NavItem icon={<Sparkles className="w-5 h-5" />} label="Buy Tokens" onClick={() => navigate("/premium")} />
        </nav>

        {/* User Section */}
        {user && (
          <div className="p-4 border-t border-slate-200/50">
            <div className="flex items-center gap-3 mb-3">
              <img
                src={user.user_metadata?.avatar_url || "https://ui-avatars.com/api/?name=User&background=random"}
                alt="Profile"
                className="w-12 h-12 rounded-full border-2 border-primary/20"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{user.user_metadata?.name || "User"}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
            
            {/* Profile Button */}
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full justify-start gap-2 mt-2"
              onClick={() => navigate("/profile")}
            >
              <ProfileIcon className="w-4 h-4" />
              My Profile
            </Button>
            
            <div className="flex gap-2 mt-3">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => navigate("/")}
              >
                <Home className="w-4 h-4 mr-1" /> Home
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate("/");
                }}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="lg:ml-64">
        {/* Header */}
        <div className="bg-white/60 backdrop-blur-xl border-b border-slate-200/30 sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate("/")}
                  className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-sm font-medium">Back to Home</span>
                </button>
                <div>
                  <h1 className="text-2xl font-display font-bold text-foreground">My Wishes</h1>
                  <p className="text-sm text-muted-foreground">Manage and track your special wishes</p>
                </div>
              </div>
              <Button 
                variant="gradient" 
                size="sm"
                onClick={() => navigate("/")}
              >
                <Plus className="w-4 h-4 mr-2" />
                New Wish
              </Button>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<Gift className="w-5 h-5" />}
            label="Total Wishes"
            value={stats.total}
            color="bg-primary/10 text-primary"
          />
          <StatCard
            icon={<Check className="w-5 h-5" />}
            label="Active"
            value={stats.active}
            color="bg-green-500/10 text-green-600"
          />
          <StatCard
            icon={<X className="w-5 h-5" />}
            label="Expired"
            value={stats.expired}
            color="bg-red-500/10 text-red-600"
          />
          <StatCard
            icon={<TrendingUp className="w-5 h-5" />}
            label="Total Views"
            value={stats.views}
            color="bg-amber-500/10 text-amber-600"
          />
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-4 mb-6 border border-border/30">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search wishes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-background/50"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex gap-2">
              <FilterButton 
                active={filter === "all"} 
                onClick={() => setFilter("all")}
                label="All"
              />
              <FilterButton 
                active={filter === "active"} 
                onClick={() => setFilter("active")}
                label="Active"
                color="text-green-600"
              />
              <FilterButton 
                active={filter === "expired"} 
                onClick={() => setFilter("expired")}
                label="Expired"
                color="text-red-600"
              />
            </div>

            {/* Sort Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Calendar className="w-4 h-4" />
                  {sort === "newest" ? "Newest" : "Oldest"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSort("newest")}>
                  Newest First
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSort("oldest")}>
                  Oldest First
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Bulk Mode Toggle */}
            <Button
              variant={bulkMode ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setBulkMode(!bulkMode);
                if (bulkMode) setSelectedIds(new Set());
              }}
              className="gap-2"
            >
              <Check className="w-4 h-4" />
              {bulkMode ? "Done" : "Select"}
            </Button>
          </div>
        </div>

        {/* Bulk Select All (when bulk mode is active) */}
        {bulkMode && greetings.length > 0 && (
          <div className="bg-primary/10 rounded-xl p-3 mb-4 flex items-center justify-between">
            <span className="text-sm text-primary font-medium">
              Select wishes to delete
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectedIds.size === greetings.length ? "Deselect All" : "Select All"}
            </Button>
          </div>
        )}

        {/* Wish List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : greetings.length === 0 ? (
            <div className="text-center py-12 bg-card/30 rounded-2xl border border-border/30">
              <Gift className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No wishes yet</h3>
              <p className="text-muted-foreground mb-4">Create your first special wish!</p>
              <Button variant="gradient" onClick={() => navigate("/")}>
                <Plus className="w-4 h-4 mr-2" />
                Create Wish
              </Button>
            </div>
          ) : (
            greetings.map((greeting, index) => (
              <WishCard
                key={greeting.id}
                greeting={greeting}
                index={index}
                getOccasionIcon={getOccasionIcon}
                getStatus={getStatus}
                isExpired={isExpired}
                handleCopyLink={handleCopyLink}
                handlePreview={handlePreview}
                handleDeleteClick={handleDeleteClick}
                handleShareClick={handleShareClick}
                handleEditClick={handleEditClick}
                copiedId={copiedId}
                selectedIds={selectedIds}
                bulkMode={bulkMode}
                onSelectOne={handleSelectOne}
              />
            ))
          )}
        </div>

        {/* Pagination */}
        {totalCount > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
              {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className={cn(currentPage === page && "bg-primary")}
                  >
                    {page}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Wish</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{greetingToDelete?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Confirmation Dialog */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-5 h-5" />
              Edit Greeting
            </DialogTitle>
            <DialogDescription>
              Editing "{greetingToEdit?.title}" will cost <span className="font-semibold text-primary">100 tokens</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current Balance:</span>
                <span className="font-medium">{userTokens} tokens</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Edit Cost:</span>
                <span className="font-medium text-destructive">-100 tokens</span>
              </div>
              <div className="border-t pt-2 flex justify-between text-sm font-medium">
                <span>After Edit:</span>
                <span className={userTokens >= 100 ? "text-green-600" : "text-red-600"}>
                  {userTokens >= 100 ? userTokens - 100 : 0} tokens
                </span>
              </div>
            </div>
            {userTokens < 100 && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800">
                  ⚠️ You don't have enough tokens. Please purchase more to edit greetings.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModalOpen(false)} disabled={editing}>
              Cancel
            </Button>
            <Button 
              variant="gradient" 
              onClick={handleEditConfirm}
              disabled={editing || tokenLoading || userTokens < 100}
            >
              {editing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Editing...
                </>
              ) : (
                <>
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit - 100 tokens
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Modal with QR Code */}
      <ShareModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        shareUrl={shareData.url}
        title={shareData.title}
        recipientName={shareData.recipient}
      />

      {/* Bulk Action Bar */}
      {bulkMode && selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-4 z-50">
          <span className="text-sm font-medium">{selectedIds.size} selected</span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleBulkDelete}
              disabled={deleting}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setBulkMode(false);
                setSelectedIds(new Set());
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default Dashboard;
