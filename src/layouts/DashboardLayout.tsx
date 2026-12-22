import { useState, useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  BookOpen, 
  BarChart3, 
  Settings, 
  LogOut,
  Menu,
  Bell,
  Search,
  Store,
  UserSquare2,
  FileText,
  Sun,
  Moon,
  CreditCard,
  Lock,
  ArrowRight,
  ArrowDownToLine
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { API_BASE_URL, isTokenExpired, isTokenExpiringSoon, refreshToken } from "@/config/api";

const adminLinks = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Agents", href: "/admin/agents", icon: UserSquare2 },
  { name: "Shops", href: "/admin/shops", icon: Store },
  { name: "Reports", href: "/admin/reports", icon: FileText },
  { name: "Audit Accounts", href: "/admin/audit-users", icon: UserSquare2 },
  { name: "Telegram Gateway", href: "/admin/telegram-gateway", icon: Settings },
];

const agentLinks = [
  { name: "Dashboard", href: "/agent", icon: LayoutDashboard },
  { name: "Register Shop", href: "/agent/register-shop", icon: Store },
  { name: "My Shops", href: "/agent/shops", icon: Package },
];

const auditLinks = [
  { name: "Registered Shops", href: "/audit", icon: Store },
];

export default function DashboardLayout() {
  const { shopId: routeShopId } = useParams<{ shopId: string }>();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState(() => {
    return document.cookie.includes("googtrans=/en/kn") ? "kn" : "en";
  });
  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      return document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
    return "light";
  });
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const toggleLanguage = () => {
    const newLang = language === "en" ? "kn" : "en";
    setLanguage(newLang);
    
    if (newLang === "kn") {
      document.cookie = "googtrans=/en/kn; path=/";
    } else {
      document.cookie = "googtrans=/en/en; path=/";
      // Clear cookie completely to revert to original
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=${window.location.hostname}; path=/;`;
    }
    window.location.reload();
  };

  const shopData = localStorage.getItem("shop");
  const userData = localStorage.getItem("user");
  const currentShop = shopData ? JSON.parse(shopData) : null;
  const currentUser = userData ? JSON.parse(userData) : null;

  const currentShopId = routeShopId || currentShop?._id || currentUser?.shopId || "";

  const shopLinks = currentShopId
    ? [
        { name: "Dashboard", href: `/shop/${currentShopId}`, icon: LayoutDashboard },
        { name: "Incoming", href: `/shop/${currentShopId}/incoming`, icon: ArrowDownToLine },
        { name: "Inventory", href: `/shop/${currentShopId}/inventory`, icon: Package },
        { name: "Farmers", href: `/shop/${currentShopId}/farmers`, icon: Users },
        { name: "Sales", href: `/shop/${currentShopId}/sales`, icon: ShoppingCart },
        { name: "Credit Ledger", href: `/shop/${currentShopId}/credit`, icon: BookOpen },
        { name: "Reports", href: `/shop/${currentShopId}/reports`, icon: BarChart3 },
        { name: "Software Billing", href: `/shop/${currentShopId}/billing`, icon: CreditCard },
        { name: "Notification", href: `/shop/${currentShopId}/notification`, icon: Bell },
      ]
    : [
        { name: "Dashboard", href: "/shop", icon: LayoutDashboard },
        { name: "Incoming", href: "/shop/incoming", icon: ArrowDownToLine },
        { name: "Inventory", href: "/shop/inventory", icon: Package },
        { name: "Farmers", href: "/shop/farmers", icon: Users },
        { name: "Sales", href: "/shop/sales", icon: ShoppingCart },
        { name: "Credit Ledger", href: "/shop/credit", icon: BookOpen },
        { name: "Reports", href: "/shop/reports", icon: BarChart3 },
        { name: "Software Billing", href: "/shop/billing", icon: CreditCard },
        { name: "Notification", href: "/shop/notification", icon: Bell },
      ];

  const currentPath = location.pathname;
  const isAuditPortal = currentPath.startsWith("/audit");
  let sidebarLinks = shopLinks;
  if (currentPath.startsWith("/admin")) {
    sidebarLinks = adminLinks;
  } else if (currentPath.startsWith("/agent")) {
    sidebarLinks = agentLinks;
  } else if (isAuditPortal) {
    sidebarLinks = auditLinks;
  }

  const displayName = currentShop?.name || currentUser?.name || "AgroFlow User";
  const displaySubtext = currentUser?.phone || currentShop?.phone || currentUser?.email || "Shop Admin";
  const initials = displayName.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase() || "AF";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("shop");
    localStorage.removeItem("auditShopAccess");
    navigate("/auth/login");
  };

  // Proactive Session Keep-Alive & Auto-Renewal
  useEffect(() => {
    const keepSessionAlive = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      // If token is expired or expiring within 7 days, refresh it now
      if (isTokenExpired(token) || isTokenExpiringSoon(token, 7 * 24 * 60)) {
        await refreshToken();
      }
    };

    keepSessionAlive();
    const interval = setInterval(keepSessionAlive, 15 * 60 * 1000); // Check every 15 minutes
    return () => clearInterval(interval);
  }, []);

  const [subscriptionStatus, setSubscriptionStatus] = useState<string>(() => {
    return currentShop?.subscriptionStatus || "ACTIVE";
  });
  const [isSubscriptionEnforced, setIsSubscriptionEnforced] = useState<boolean>(() => {
    return currentShop?.isSubscriptionEnforced || false;
  });

  useEffect(() => {
    const checkSub = async () => {
      const token = localStorage.getItem("token");
      if (!token || !currentPath.startsWith("/shop")) return;
      try {
        const res = await fetch(`${API_BASE_URL}/subscription/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const d = await res.json();
        if (res.ok && d.success && d.data) {
          setSubscriptionStatus(d.data.subscriptionStatus);
          setIsSubscriptionEnforced(d.data.isSubscriptionEnforced);
        }
      } catch (err) {
        // Backend not reachable or offline
      }
    };
    checkSub();
  }, [location.pathname]);

  const isSubLocked = currentPath.startsWith("/shop") && 
    !currentPath.endsWith("/billing") && 
    isSubscriptionEnforced && 
    subscriptionStatus !== "ACTIVE";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`${sidebarOpen ? "w-64" : "w-20"} transition-all duration-300 ease-in-out border-r border-sky-700/40 bg-sky-600 dark:bg-sky-700 text-white flex-col z-50 fixed md:relative h-full ${mobileMenuOpen ? "flex" : "hidden md:flex"}`}
      >
        <div className="h-16 flex items-center justify-center border-b border-sky-500/40 px-4">
          {sidebarOpen ? (
            <div className="flex flex-col items-center justify-center">
              <h2 className="text-xl font-bold text-white leading-none">AgriFlow</h2>
              <span className="text-[9px] text-sky-100 uppercase tracking-widest font-semibold mt-1">By BluNet IT Services</span>
            </div>
          ) : (
            <h2 className="text-xl font-bold text-white">AF</h2>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-2">
            {sidebarLinks.map((link) => {
              const isDashboard = link.name === "Dashboard";
              const isActive = isDashboard
                ? (location.pathname === link.href || location.pathname === `${link.href}/dashboard`)
                : (location.pathname === link.href || location.pathname.startsWith(`${link.href}/`));
              const Icon = link.icon;
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                    isActive 
                      ? "bg-white/25 text-white font-semibold shadow-sm backdrop-blur-sm" 
                      : "text-white/85 hover:bg-white/15 hover:text-white"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                  title={!sidebarOpen ? link.name : undefined}
                >
                  <Icon className={`flex-shrink-0 ${sidebarOpen ? "mr-3" : "mx-auto"} h-5 w-5 text-white`} />
                  {sidebarOpen && <span>{link.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-sky-500/40 space-y-2">
          {!isAuditPortal && (
            <Link
              to={currentShopId ? `/shop/${currentShopId}/settings` : "/settings"}
              className="flex items-center px-3 py-2.5 text-sm font-medium rounded-md text-white/85 hover:bg-white/15 hover:text-white transition-colors"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Settings className={`flex-shrink-0 ${sidebarOpen ? "mr-3" : "mx-auto"} h-5 w-5 text-white`} />
              {sidebarOpen && <span>Settings</span>}
            </Link>
          )}
          <button
            onClick={() => {
              handleLogout();
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center px-3 py-2.5 text-sm font-medium rounded-md text-red-100 hover:bg-red-500/20 hover:text-white transition-colors"
          >
            <LogOut className={`flex-shrink-0 ${sidebarOpen ? "mr-3" : "mx-auto"} h-5 w-5 text-white`} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navigation */}
        <header className="h-16 flex items-center justify-between border-b bg-card px-4 lg:px-6 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="hidden md:flex">
              <Menu className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="hidden sm:flex items-center relative w-64 lg:w-96">
              <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search anything..."
                className="pl-9 bg-muted/50 border-transparent focus-visible:bg-background focus-visible:ring-primary/20"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4">
            <Button 
              variant="outline" 
              size="sm" 
              className="text-muted-foreground font-semibold px-2 border-primary/20 hover:bg-primary/5"
              onClick={toggleLanguage}
            >
              {language === "en" ? "EN/ಕನ್ನಡ" : "ಕನ್ನಡ/EN"}
            </Button>
            
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-muted-foreground hover:bg-primary/5 hidden sm:flex"
              onClick={toggleTheme}
            >
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>

            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive"></span>
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {displaySubtext}
                    </p>
                    {currentShopId && (
                      <p className="text-[10px] text-muted-foreground/75 font-mono pt-1">
                        ID: {currentShopId}
                      </p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {!isAuditPortal && (
                  <>
                    <DropdownMenuItem onClick={() => navigate(currentShopId ? `/shop/${currentShopId}/billing` : "/shop/billing")}>
                      Software Billing & Plans
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(currentShopId ? `/shop/${currentShopId}/settings` : "/settings")}>
                      Settings
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Area with blur lock overlay when pending payment */}
        <main className="flex-1 overflow-y-auto bg-background p-4 md:p-6 lg:p-8 relative">
          <div className={isSubLocked ? "filter blur-md pointer-events-none select-none" : ""}>
            <Outlet />
          </div>

          {isSubLocked && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm">
              <div className="max-w-md w-full bg-card border border-primary/20 shadow-2xl rounded-2xl p-6 text-center space-y-5 animate-in fade-in zoom-in duration-300">
                <div className="mx-auto bg-primary/10 text-primary p-4 rounded-full w-16 h-16 flex items-center justify-center shadow-inner">
                  <Lock className="h-8 w-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold tracking-tight text-foreground">
                    Subscription Activation Required
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Your store registration is complete. To unlock full real-time POS billing, inventory tracking, credit ledger, and daily Telegram reports, please activate your AutoPay plan.
                  </p>
                </div>

                <Button
                  size="lg"
                  className="w-full gradient-btn shadow-md py-6 text-base font-semibold"
                  onClick={() => navigate(currentShopId ? `/shop/${currentShopId}/billing` : "/shop/billing")}
                >
                  <CreditCard className="mr-2 h-5 w-5" />
                  Go to Billing & Activate AutoPay
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
