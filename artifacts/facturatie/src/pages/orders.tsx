import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Order, Customer, PurchaseInvoice } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Printer, ShoppingCart, FileSpreadsheet, Calendar, Wrench, Archive, FolderOpen, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useReactToPrint } from "react-to-print";
import { PrintableDocument } from "@/components/PrintableDocument";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Orders() {
  const { orders, customers, technicians, projects, quotes, workOrders, invoices, purchaseInvoices, addInvoice, addWorkOrder, updateOrder, updateQuote, updateWorkOrder, updateInvoice } = useStore();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Planning state
  const [selectedOrderForPlanning, setSelectedOrderForPlanning] = useState<Order | null>(null);
  const [scheduledDate, setScheduledDate] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [isPlanningOpen, setIsPlanningOpen] = useState(false);

  // Edit state
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
      const orderToEdit = orders.find(o => o.id === editId);
      if (orderToEdit && !editingOrder) {
        setEditingOrder(orderToEdit);
      }
    }
  }, [orders, window.location.search]);

  const convertToInvoice = (order: Order) => {
    addInvoice({
      customerId: order.customerId,
      orderId: order.id,
      projectId: order.projectId,
      date: new Date().toLocaleDateString('nl-BE'),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('nl-BE'),
      items: order.items,
      status: 'draft'
    });
    updateOrder(order.id, { status: 'invoiced' });
    toast({ title: "Succes", description: "Factuur aangemaakt." });
    setLocation("/invoices");
  };

  const createWorkOrder = (order: Order) => {
    addWorkOrder({
      orderId: order.id,
      orderNumber: order.number,
      customerId: order.customerId,
      projectId: order.projectId,
      performedWork: "",
      commentsForCustomer: "",
      photos: [],
      status: 'pending',
      date: new Date().toLocaleDateString('nl-BE'),
      hoursWorked: 0,
      todos: []
    });

    toast({ 
      title: "Werkorder aangemaakt", 
      description: `Werkorder voor bestelbon ${order.number} is aangemaakt en staat klaar om in te plannen.` 
    });
    
    setLocation("/work-orders");
  };

  const handleArchive = (order: Order) => {
    updateOrder(order.id, { status: 'archived' });
    
    // Auto-archive related documents
    if (order.quoteId) {
      updateQuote(order.quoteId, { status: 'archived' });
    }
    
    // Find and archive related work orders
    const relatedWorkOrders = workOrders.filter(wo => wo.orderId === order.id);
    relatedWorkOrders.forEach(wo => {
      updateWorkOrder(wo.id, { status: 'archived' });
    });
    
    // Find and archive related invoices
    const relatedInvoices = invoices.filter(inv => inv.orderId === order.id);
    relatedInvoices.forEach(inv => {
      updateInvoice(inv.id, { status: 'archived' });
    });
    
    toast({ title: "Gearchiveerd", description: `Bestelbon ${order.number} en alle bijbehorende documenten (offertes, werkbonnen, facturen) zijn gearchiveerd.` });
  };

  const activeOrders = orders.filter(o => o.status !== 'archived');
  const archivedOrders = orders.filter(o => o.status === 'archived');

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bestelbonnen</h1>
          <p className="text-muted-foreground">Beheer al uw bestellingen en archieven.</p>
        </div>
      </div>

      <Tabs defaultValue="active" className="mt-6">
        <TabsList>
          <TabsTrigger value="active" className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" /> Actief
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2">
            <Archive className="h-4 w-4" /> Archief
          </TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-4 mt-4">
          {activeOrders.map((order) => {
            const customer = customers.find(c => c.id === order.customerId);
            const total = order.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            const isPending = order.status === 'pending';
            
            return (
              <Card key={order.id}>
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold">{order.number}</h3>
                        <span className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider",
                          order.status === 'invoiced' ? "bg-blue-100 text-blue-700" :
                          order.status === 'scheduled' ? "bg-purple-100 text-purple-700" :
                          "bg-amber-100 text-amber-700"
                        )}>
                          {order.status === 'invoiced' ? 'Gefactureerd' : 
                           order.status === 'scheduled' ? 'Gepland' : 'Wachtend'}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{customer?.name} • {order.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right mr-2">
                      <p className="font-bold">€ {total.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">Excl. BTW</p>
                    </div>
                    <div className="flex gap-2">
                      {isPending && (
                        <Button variant="secondary" size="sm" onClick={() => createWorkOrder(order)}>
                          <Wrench className="mr-2 h-4 w-4" /> Maak Werkorder
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setEditingOrder(order)} title="Bewerken">
                        <Edit className="h-4 w-4" />
                      </Button>
                      {order.status !== 'invoiced' && (
                        <Button variant="outline" size="sm" onClick={() => convertToInvoice(order)} title="Factureren">
                          <FileSpreadsheet className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => handleArchive(order)}>
                        <Archive className="mr-2 h-4 w-4" />
                      </Button>
                      {customer && <PrintButton order={order} customer={customer} />}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {activeOrders.length === 0 && (
            <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
              Geen actieve bestelbonnen.
            </div>
          )}
        </TabsContent>
        <TabsContent value="archived" className="space-y-4 mt-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-center gap-3 mb-4">
            <FolderOpen className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800 font-medium">Archiefmap: Alle gearchiveerde bestelbonnen.</p>
          </div>
          {archivedOrders.map((order) => {
            const customer = customers.find(c => c.id === order.customerId);
            const total = order.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            return (
              <Card key={order.id} className="opacity-75 shadow-none grayscale-[0.5]">
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700">{order.number}</h3>
                      <p className="text-sm text-muted-foreground">{customer?.name} • {order.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right mr-2">
                      <p className="font-bold">€ {total.toFixed(2)}</p>
                    </div>
                    {customer && <PrintButton order={order} customer={customer} />}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingOrder} onOpenChange={(open) => !open && setEditingOrder(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Bestelbon {editingOrder?.number} Bewerken</DialogTitle>
          </DialogHeader>
          {editingOrder && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto py-4 pr-2">
              <div className="space-y-6">
                <h4 className="font-semibold text-lg border-b pb-2">Bestelbon Details</h4>
                <div className="space-y-2">
                  <Label>Koppel aan Project</Label>
                  <Select 
                    value={editingOrder.projectId || "none"} 
                    onValueChange={(val) => setEditingOrder({ ...editingOrder, projectId: val === "none" ? undefined : val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Geen project gekoppeld" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Geen project</SelectItem>
                      {projects.filter(p => p.customerId === editingOrder.customerId).map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  <Label>Bestelde Artikelen</Label>
                  {editingOrder.items.map((item, idx) => (
                    <div key={item.id} className="p-4 border rounded-lg space-y-3 bg-slate-50/50">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase text-slate-500">Omschrijving</Label>
                        <Input 
                          value={item.description}
                          onChange={(e) => {
                            const updated = [...editingOrder.items];
                            updated[idx].description = e.target.value;
                            setEditingOrder({ ...editingOrder, items: updated });
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <Label className="text-xs font-bold uppercase text-slate-500">Aantal</Label>
                          <Input 
                            type="number"
                            value={item.quantity}
                            onChange={(e) => {
                              const updated = [...editingOrder.items];
                              updated[idx].quantity = Number(e.target.value);
                              setEditingOrder({ ...editingOrder, items: updated });
                            }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-bold uppercase text-slate-500">Prijs</Label>
                          <Input 
                            type="number"
                            step="0.01"
                            value={item.price}
                            onChange={(e) => {
                              const updated = [...editingOrder.items];
                              updated[idx].price = Number(e.target.value);
                              setEditingOrder({ ...editingOrder, items: updated });
                            }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-bold uppercase text-slate-500">Totaal</Label>
                          <p className="h-10 flex items-center font-bold">€ {(item.quantity * item.price).toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="space-y-6">
                <h4 className="font-semibold text-lg border-b pb-2 flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-primary" /> 
                  Gekoppelde Aankoopfacturen
                </h4>
                
                <div className="space-y-3">
                  {(() => {
                    const linkedInvoices = purchaseInvoices.filter(pi => pi.orderId === editingOrder.id);
                    
                    if (linkedInvoices.length === 0) {
                      return (
                        <div className="p-8 text-center border border-dashed rounded-lg bg-slate-50">
                          <p className="text-muted-foreground text-sm">Geen aankoopfacturen gekoppeld aan deze bestelbon.</p>
                        </div>
                      );
                    }
                    
                    return linkedInvoices.map(pi => (
                      <div key={pi.id} className="p-4 border rounded-lg bg-white shadow-sm flex flex-col gap-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold">{pi.supplierName}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <FileSpreadsheet className="w-3 h-3" /> {pi.number}
                            </p>
                          </div>
                          <div className="text-right flex flex-col items-end gap-2">
                            <div>
                              <p className="font-bold">€ {pi.totalAmount.toFixed(2)}</p>
                              <span className={cn(
                                "text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider mt-1 inline-block",
                                pi.status === 'paid' ? "bg-green-100 text-green-700" :
                                pi.status === 'booked' ? "bg-yellow-100 text-yellow-700" :
                                pi.status === 'new' ? "bg-blue-100 text-blue-700" :
                                "bg-slate-100 text-slate-700"
                              )}>
                                {pi.status === 'new' ? 'Nieuw' : 
                                 pi.status === 'booked' ? 'Ingeboekt' : 
                                 pi.status === 'paid' ? 'Betaald' : 'Archief'}
                              </span>
                            </div>
                            <PurchaseInvoicePrintButton invoice={pi} />
                          </div>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="mt-4 pt-4 border-t">
            <Button variant="ghost" onClick={() => setEditingOrder(null)}>Annuleer</Button>
            <Button onClick={() => {
              if (editingOrder) {
                updateOrder(editingOrder.id, { items: editingOrder.items, projectId: editingOrder.projectId });
                toast({ title: "Opgeslagen", description: `Bestelbon ${editingOrder.number} is bijgewerkt.` });
                setEditingOrder(null);
              }
            }}>Opslaan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function PrintButton({ order, customer }: { order: Order, customer: Customer }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon"><Printer className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>PDF Voorbeeld - {order.number}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-4">
          <Button onClick={() => handlePrint()} className="shadow-lg shadow-primary/20">Sla op als PDF / Print</Button>
        </div>
        <div className="border shadow-sm p-4 bg-white">
           <PrintableDocument 
             ref={componentRef}
             type="Bestelbon"
             number={order.number}
             date={order.date}
             customer={customer}
             items={order.items}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PurchaseInvoicePrintButton({ invoice }: { invoice: PurchaseInvoice }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs">
          <Printer className="h-3 w-3 mr-1" /> Bekijk PDF
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>PDF Voorbeeld - {invoice.number}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-4">
          <Button onClick={() => handlePrint()} className="shadow-lg shadow-primary/20">Sla op als PDF / Print</Button>
        </div>
        <div className="border shadow-sm p-4 bg-white">
           <PrintableDocument 
             ref={componentRef}
             type="Aankoopfactuur"
             number={invoice.number}
             date={invoice.date}
             dueDate={invoice.dueDate}
             customer={{ name: invoice.supplierName, vatNumber: invoice.supplierVat }}
             amount={invoice.amount}
             vatAmount={invoice.vatAmount}
             totalAmount={invoice.totalAmount}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
