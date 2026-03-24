import { Link, useLocation } from "wouter";
import { Users, FileText, FileSpreadsheet, LayoutDashboard, Printer, ShoppingCart, Calendar, Wrench, HardHat, Package, Truck, Layers, FolderGit2, Receipt, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFpAuth } from "@/lib/fp-auth";

const ADMIN_NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Klanten", icon: Users },
  { href: "/projects", label: "Projecten", icon: FolderGit2 },
  { href: "/suppliers", label: "Leveranciers", icon: Truck },
  { href: "/technicians", label: "Techniekers", icon: HardHat },
  { href: "/products", label: "Artikels", icon: Package },
  { href: "/documents", label: "Alle Documenten", icon: Layers },
  { href: "/quotes", label: "Offertes", icon: FileText },
  { href: "/orders", label: "Bestelbonnen", icon: ShoppingCart },
  { href: "/planning", label: "Planning", icon: Calendar },
  { href: "/work-orders", label: "Werkorders", icon: Wrench },
  { href: "/purchase-invoices", label: "Aankoopfacturen", icon: Receipt },
  { href: "/invoices", label: "Verkoopfacturen", icon: FileSpreadsheet },
];

const PLANNING_ONLY_NAV_ITEMS = [
  { href: "/planning", label: "Planning", icon: Calendar },
  { href: "/work-orders", label: "Werkorders", icon: Wrench },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useFpAuth();

  const navItems = user?.role === "admin" ? ADMIN_NAV_ITEMS : PLANNING_ONLY_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-background flex text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar hidden md:flex flex-col">
        <div className="p-6 border-b border-sidebar-border">
          <h1 className="text-xl font-bold font-display tracking-tight text-sidebar-primary flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary text-primary-foreground flex items-center justify-center">
              <Printer className="w-5 h-5" />
            </div>
            Facturatie<span className="text-primary">Pro</span>
          </h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            
            return (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                )}>
                  <Icon className="w-4 h-4" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-2">
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.email}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {user?.role === "admin" ? "Beheerder" : "Planning & Werkorders"}
            </p>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Afmelden
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="h-16 border-b border-border bg-background px-6 flex items-center justify-between md:hidden">
          <span className="font-bold text-xl text-sidebar-primary flex items-center gap-2">
            <Printer className="w-5 h-5" />
            FacturatiePro
          </span>
          <button onClick={logout} className="text-sm text-muted-foreground">
            <LogOut className="w-4 h-4" />
          </button>
        </header>
        <div className="p-6 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </div>
      </main>
    </div>
  );
}
