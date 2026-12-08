import type { User as SupabaseUser } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Gift, Home, LogOut, Sparkles, User, User as ProfileIcon, Wand2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { NavItem } from "./NavItem";
import { useNavigate } from "react-router-dom";

interface DashboardSidebarProps {
  user: SupabaseUser | null;
}

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const navigate = useNavigate();
  return (
    <>
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-white/80 dark:bg-slate-950/70 backdrop-blur-xl border-r border-slate-200/50 dark:border-white/10 hidden lg:flex flex-col z-40">
        {/* Logo */}
        <div className="p-6 border-b border-slate-200/50 dark:border-white/10">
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
          <NavItem icon={<Wand2 className="w-5 h-5" />} label="Animation Gallery" onClick={() => navigate("/animations")} />
          <NavItem icon={<Sparkles className="w-5 h-5" />} label="Buy Tokens" onClick={() => navigate("/premium")} />
        </nav>

        {/* User Section */}
        {user && (
          <div className="p-4 border-t border-slate-200/50 dark:border-white/10">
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
                aria-label="Sign out"
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate("/");
                }}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
