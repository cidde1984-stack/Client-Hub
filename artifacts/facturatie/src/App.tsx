import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import Suppliers from "@/pages/suppliers";
import Technicians from "@/pages/technicians";
import Products from "@/pages/products";
import Quotes from "@/pages/quotes";
import Orders from "@/pages/orders";
import Invoices from "@/pages/invoices";
import Planning from "@/pages/planning";
import WorkOrders from "@/pages/work-orders";
import Documents from "@/pages/documents";
import Projects from "@/pages/projects";
import PurchaseInvoices from "@/pages/purchase-invoices";
import Login from "@/pages/login";
import { FpAuthProvider, useFpAuth } from "@/lib/fp-auth";

const queryClient = new QueryClient();

const PLANNING_ONLY_PATHS = ["/planning", "/work-orders"];

function Router() {
  const { user } = useFpAuth();
  const [location, setLocation] = useLocation();
  const isAdmin = user?.role === "admin";
  const isPlanningOnly = user?.role === "planning_only";

  // Role guard: if planning_only user tries to access admin-only paths, redirect
  if (isPlanningOnly && !PLANNING_ONLY_PATHS.includes(location) && location !== "/") {
    setLocation("/planning");
    return null;
  }

  return (
    <Switch>
      <Route path="/" component={isAdmin ? Dashboard : Planning} />
      <Route path="/planning" component={Planning} />
      <Route path="/work-orders" component={WorkOrders} />
      {isAdmin && (
        <>
          <Route path="/customers" component={Customers} />
          <Route path="/projects" component={Projects} />
          <Route path="/suppliers" component={Suppliers} />
          <Route path="/technicians" component={Technicians} />
          <Route path="/products" component={Products} />
          <Route path="/documents" component={Documents} />
          <Route path="/quotes" component={Quotes} />
          <Route path="/orders" component={Orders} />
          <Route path="/purchase-invoices" component={PurchaseInvoices} />
          <Route path="/invoices" component={Invoices} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useFpAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Laden...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Login />;
  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <FpAuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthGuard>
              <Router />
            </AuthGuard>
          </WouterRouter>
          <Toaster />
        </FpAuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
