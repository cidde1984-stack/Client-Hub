import { Switch, Route, Router as WouterRouter } from "wouter";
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

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/customers" component={Customers} />
      <Route path="/projects" component={Projects} />
      <Route path="/suppliers" component={Suppliers} />
      <Route path="/technicians" component={Technicians} />
      <Route path="/products" component={Products} />
      <Route path="/documents" component={Documents} />
      <Route path="/quotes" component={Quotes} />
      <Route path="/orders" component={Orders} />
      <Route path="/planning" component={Planning} />
      <Route path="/work-orders" component={WorkOrders} />
      <Route path="/purchase-invoices" component={PurchaseInvoices} />
      <Route path="/invoices" component={Invoices} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
