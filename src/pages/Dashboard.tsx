import { useEffect, useState, useCallback } from "react";
import { GREETING_OWNER_COLUMNS } from "@/lib/greetingApi";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Gift, Calendar, TrendingUp, ChevronLeft, Check, X, Loader2, Home } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { occasions } from "@/types/greeting";

import ShareModal from "@/components/ShareModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { copyText } from "@/lib/clipboard";

import { StatCard } from "./dashboard/StatCard";
import { CreationAllowanceCard } from "./dashboard/CreationAllowanceCard";
import { FilterButton } from "./dashboard/FilterButton";
import { WishCard } from "./dashboard/WishCard";
import { DashboardSidebar } from "./dashboard/DashboardSidebar";
import { DashboardPagination } from "./dashboard/DashboardPagination";
import { DeleteGreetingDialog } from "./dashboard/DeleteGreetingDialog";
import { BulkActionBar } from "./dashboard/BulkActionBar";
import { ITEMS_PER_PAGE } from "./dashboard/constants";
import type { Greeting, Stats, FilterType, SortType } from "./dashboard/types";
import { applyPageMeta } from "@/lib/pageMeta";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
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
  
  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);

  useEffect(() => {
    applyPageMeta({ title: "Dashboard", description: "Manage your greetings, views and creation allowance." });
  }, []);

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

      // Load all of the owner's greetings once, then search/filter/sort/paginate in the browser.
      // The previous version interpolated the search box straight into a PostgREST `.or()` filter,
      // so a comma or bracket broke the request, and the stats cards silently changed while searching.
      const { data: allData, error: allError } = await supabase
        .from("greetings")
        .select(GREETING_OWNER_COLUMNS)
        .eq("user_id", user.id);

      if (allError) throw allError;

      const all = allData || [];
      const q = debouncedSearch.trim().toLowerCase();

      let filteredData = all;

      if (q) {
        filteredData = filteredData.filter((g) =>
          [g.title, g.recipient_name, g.sender_name]
            .some((v) => typeof v === "string" && v.toLowerCase().includes(q)),
        );
      }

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

      // Stats always describe the whole account, never the current search results.
      const nowDate = new Date();
      const activeCount = all.filter(g => g.is_active !== false && (!g.expires_at || new Date(g.expires_at) > nowDate)).length;
      const expiredCount = all.length - activeCount;
      const totalViews = all.reduce((sum, g) => sum + (g.views_count || 0), 0);
      setStats({
        total: all.length,
        active: activeCount,
        expired: expiredCount,
        views: totalViews
      });

      setGreetings(paginatedData || []);
    } catch (error) {
      console.error("Error fetching greetings:", error);
      toast.error("Failed to load greetings");
    } finally {
      setLoading(false);
    }
  }, [user, currentPage, filter, sort, debouncedSearch]);

  // Typing should not fire a Supabase request on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (user) {
      fetchGreetings();
    }
  }, [user, fetchGreetings]);

  // Reset page when filter/search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, debouncedSearch]);

  // A selection made on one page/search must not silently carry over to a different list.
  useEffect(() => {
    setSelectedIds(new Set());
  }, [filter, debouncedSearch, currentPage]);

  // If the list shrinks (search, delete, expiry) while viewing a later page, fall back to the last real page.
  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
    if (currentPage > lastPage) setCurrentPage(lastPage);
  }, [totalCount, currentPage]);

  const getOccasionIcon = (occasionId: string) => {
    const occasion = occasions.find(o => o.id === occasionId);
    return occasion?.icon || "🎁";
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const getStatus = (greeting: Greeting) => {
    // A greeting can be switched off before its expiry date. The filter already treats it as expired;
    // the card must agree with the filter instead of calling it "Active".
    if (greeting.is_active === false) return "expired";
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
    const ok = await copyText(link);
    if (!ok) {
      toast.error("Failed to copy link");
      return;
    }
    setCopiedId(greeting.id);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePreview = (greeting: Greeting) => {
    const link = getShareLink(greeting.short_code);
    window.open(link, "_blank", "noopener,noreferrer");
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

    const ids = Array.from(selectedIds);
    setDeleting(true);
    try {
      // One request. Supabase reports failures in `error` (it does not throw), so it must be checked:
      // the old loop reported success even when every delete had failed.
      const { error } = await supabase.from("greetings").delete().in("id", ids);
      if (error) throw error;

      toast.success(`${ids.length} wish${ids.length === 1 ? '' : 'es'} deleted successfully`);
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

  // Editing an existing greeting is free: opening the editor never charges tokens.
  const handleEditClick = (greeting: Greeting) => {
    navigate(`/dashboard/edit/${greeting.id}`);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30">
      <DashboardSidebar user={user} />

      {/* Main Content */}
      <div className="lg:ml-64">
        {/* Header */}
        <div className="bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl border-b border-slate-200/30 dark:border-white/10 sticky top-0 z-30">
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
              <div className="flex items-center gap-2">
                <ThemeToggle />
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
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <CreationAllowanceCard />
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

        <DashboardPagination currentPage={currentPage} setCurrentPage={setCurrentPage} totalCount={totalCount} totalPages={totalPages} />

      </div>

      <DeleteGreetingDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} greeting={greetingToDelete} deleting={deleting} onConfirm={handleDeleteConfirm} />

      {/* Share Modal with QR Code */}
      <ShareModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        shareUrl={shareData.url}
        title={shareData.title}
        recipientName={shareData.recipient}
      />

      <BulkActionBar bulkMode={bulkMode} selectedIds={selectedIds} setSelectedIds={setSelectedIds} setBulkMode={setBulkMode} deleting={deleting} handleBulkDelete={handleBulkDelete} />

      </div>
    </div>
  );
};

export default Dashboard;
