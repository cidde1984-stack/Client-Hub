import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { useStore, PurchaseInvoice, Project, Order } from "@/lib/mock-data";
import { format } from "date-fns";
import { nlBE } from "date-fns/locale";
import { Plus, Search, FileSpreadsheet, Building2, Calendar, FileText, ChevronDown, ChevronUp, Clock, Euro, CheckCircle2, Archive, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function PurchaseInvoices() {
  const { purchaseInvoices, projects, orders, addPurchaseInvoice, updatePurchaseInvoice } = useStore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<PurchaseInvoice | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    supplierName: "",
    supplierVat: "",
    number: "",
    date: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    amount: "",
    vatAmount: "",
    projectId: "none",
    orderId: "none",
    status: "new" as PurchaseInvoice['status']
  });

  const filteredInvoices = useMemo(() => {
    return purchaseInvoices.filter(inv => {
      const search = searchTerm.toLowerCase();
      return (
        inv.supplierName.toLowerCase().includes(search) ||
        inv.number.toLowerCase().includes(search) ||
        inv.supplierVat.toLowerCase().includes(search)
      );
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [purchaseInvoices, searchTerm]);

  const openNewDialog = () => {
    setEditingInvoice(null);
    setFormData({
      supplierName: "",
      supplierVat: "",
      number: `PFAC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(4, '0')}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      amount: "",
      vatAmount: "",
      projectId: "none",
      orderId: "none",
      status: "new"
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (invoice: PurchaseInvoice, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingInvoice(invoice);
    setFormData({
      supplierName: invoice.supplierName,
      supplierVat: invoice.supplierVat,
      number: invoice.number,
      date: invoice.date,
      dueDate: invoice.dueDate,
      amount: invoice.amount.toString(),
      vatAmount: invoice.vatAmount.toString(),
      projectId: invoice.projectId || "none",
      orderId: invoice.orderId || "none",
      status: invoice.status
    });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.supplierName || !formData.amount || !formData.number) {
      toast({
        title: "Fout",
        description: "Vul alle verplichte velden in",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(formData.amount);
    const vatAmount = parseFloat(formData.vatAmount || "0");
    const totalAmount = amount + vatAmount;

    if (editingInvoice) {
      updatePurchaseInvoice(editingInvoice.id, {
        supplierName: formData.supplierName,
        supplierVat: formData.supplierVat,
        number: formData.number,
        date: formData.date,
        dueDate: formData.dueDate,
        amount,
        vatAmount,
        totalAmount,
        projectId: formData.projectId === "none" ? undefined : formData.projectId,
        orderId: formData.orderId === "none" ? undefined : formData.orderId,
        status: formData.status as PurchaseInvoice['status']
      });
      toast({ title: "Succes", description: "Aankoopfactuur is bijgewerkt" });
    } else {
      addPurchaseInvoice({
        supplierName: formData.supplierName,
        supplierVat: formData.supplierVat,
        number: formData.number,
        date: formData.date,
        dueDate: formData.dueDate,
        amount,
        vatAmount,
        totalAmount,
        projectId: formData.projectId === "none" ? undefined : formData.projectId,
        orderId: formData.orderId === "none" ? undefined : formData.orderId,
        status: formData.status as PurchaseInvoice['status'],
        documentUrl: "#peppol-mockup"
      });
      toast({ title: "Succes", description: "Nieuwe aankoopfactuur is ingeboekt" });
    }
    
    setIsDialogOpen(false);
  };

  const handleStatusChange = (id: string, newStatus: PurchaseInvoice['status'], e: React.MouseEvent) => {
    e.stopPropagation();
    updatePurchaseInvoice(id, { status: newStatus });
    toast({
      title: "Status bijgewerkt",
      description: `Status is gewijzigd naar ${getStatusLabel(newStatus)}`
    });
  };

  const simulatePeppolImport = () => {
    const amount = Math.floor(Math.random() * 1000) + 100;
    const vatAmount = amount * 0.21;
    
    addPurchaseInvoice({
      supplierName: ["Bouwmaterialen Peeters", "TechTrade Pro", "Elektro Van Damme"][Math.floor(Math.random() * 3)],
      supplierVat: `BE0${Math.floor(Math.random() * 800000000) + 100000000}`,
      number: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      amount,
      vatAmount,
      totalAmount: amount + vatAmount,
      status: "new",
      documentUrl: "#peppol-xml"
    });
    
    toast({
      title: "Peppol Import Succesvol",
      description: "Er is een nieuwe aankoopfactuur binnengehaald via Peppol."
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'booked': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'paid': return 'bg-green-100 text-green-800 border-green-200';
      case 'archived': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'new': return 'Nieuw (Peppol)';
      case 'booked': return 'Ingeboekt';
      case 'paid': return 'Betaald';
      case 'archived': return 'Gearchiveerd';
      default: return status;
    }
  };

  const getProjectName = (projectId?: string) => {
    if (!projectId) return null;
    const project = projects.find(p => p.id === projectId);
    return project?.name || 'Onbekend project';
  };

  const getOrderName = (orderId?: string) => {
    if (!orderId) return null;
    const order = orders.find(o => o.id === orderId);
    return order?.number || 'Onbekende bestelbon';
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Aankoopfacturen</h1>
          <p className="text-muted-foreground mt-1">Beheer inkomende facturen (Peppol) en koppel ze aan projecten.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={simulatePeppolImport} className="flex-1 sm:flex-none">
            <Euro className="w-4 h-4 mr-2" />
            Simuleer Peppol
          </Button>
          <Button onClick={openNewDialog} className="flex-1 sm:flex-none">
            <Plus className="w-4 h-4 mr-2" />
            Nieuwe Aankoop
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-card p-4 rounded-lg border shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input 
            placeholder="Zoeken op leverancier, nummer..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {filteredInvoices.length} factu(u)r(en)
        </div>
      </div>

      <div className="grid gap-4">
        {filteredInvoices.map((invoice) => {
          const isExpanded = expandedId === invoice.id;
          const projectName = getProjectName(invoice.projectId);
          const orderName = getOrderName(invoice.orderId);
          
          return (
            <div 
              key={invoice.id} 
              className={`bg-card rounded-lg border shadow-sm overflow-hidden transition-all duration-200 ${isExpanded ? 'ring-2 ring-primary/20' : 'hover:border-primary/30'}`}
            >
              {/* Header (Always visible) */}
              <div 
                className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : invoice.id)}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{invoice.supplierName}</h3>
                      <Badge variant="outline" className={getStatusColor(invoice.status)}>
                        {getStatusLabel(invoice.status)}
                      </Badge>
                      {invoice.documentUrl === '#peppol-mockup' && invoice.status === 'new' && (
                        <Badge variant="secondary" className="bg-purple-100 text-purple-800 border-purple-200">
                          Peppol
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center text-sm text-muted-foreground gap-x-4 gap-y-1">
                      <span className="flex items-center">
                        <FileText className="w-3.5 h-3.5 mr-1" />
                        {invoice.number}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1" />
                        {format(new Date(invoice.date), 'dd MMM yyyy', { locale: nlBE })}
                      </span>
                      {projectName && (
                        <span className="flex items-center text-primary">
                          <Building2 className="w-3.5 h-3.5 mr-1" />
                          Project: {projectName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-4 sm:pt-0 mt-2 sm:mt-0">
                  <div className="text-right">
                    <div className="font-bold text-lg">€ {invoice.totalAmount.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">Excl. BTW: € {invoice.amount.toFixed(2)}</div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={(e) => openEditDialog(invoice, e)}>
                          <Pencil className="w-4 h-4 text-slate-500" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Bewerk factuur</TooltipContent>
                    </Tooltip>
                    
                    <Button variant="ghost" size="icon" className="text-slate-400">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="border-t bg-slate-50/50 p-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="font-semibold flex items-center text-slate-700">
                        <Building2 className="w-4 h-4 mr-2 text-primary" />
                        Leverancier Details
                      </h4>
                      <div className="bg-white p-4 rounded-md border shadow-sm space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Naam:</span>
                          <span className="font-medium">{invoice.supplierName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">BTW Nummer:</span>
                          <span>{invoice.supplierVat || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Factuurdatum:</span>
                          <span>{format(new Date(invoice.date), 'dd/MM/yyyy')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Vervaldatum:</span>
                          <span className={new Date(invoice.dueDate) < new Date() && invoice.status !== 'paid' ? 'text-destructive font-medium' : ''}>
                            {format(new Date(invoice.dueDate), 'dd/MM/yyyy')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold flex items-center text-slate-700">
                        <FileText className="w-4 h-4 mr-2 text-primary" />
                        Koppelingen & Status
                      </h4>
                      <div className="bg-white p-4 rounded-md border shadow-sm space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="text-muted-foreground">Project:</div>
                          <div className="font-medium">{projectName || <span className="text-muted-foreground italic">Niet gekoppeld</span>}</div>
                          
                          <div className="text-muted-foreground">Bestelbon:</div>
                          <div className="font-medium">{orderName || <span className="text-muted-foreground italic">Niet gekoppeld</span>}</div>
                        </div>
                        
                        <div className="pt-3 border-t">
                          <div className="text-sm text-muted-foreground mb-2">Snelle Acties</div>
                          <div className="flex flex-wrap gap-2">
                            {invoice.status === 'new' && (
                              <Button size="sm" onClick={(e) => handleStatusChange(invoice.id, 'booked', e)}>
                                <Clock className="w-3.5 h-3.5 mr-1" /> Inboeken
                              </Button>
                            )}
                            {(invoice.status === 'new' || invoice.status === 'booked') && (
                              <Button size="sm" variant="outline" className="text-green-600 border-green-200 hover:bg-green-50" onClick={(e) => handleStatusChange(invoice.id, 'paid', e)}>
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Markeer Betaald
                              </Button>
                            )}
                            {invoice.status === 'paid' && (
                              <Button size="sm" variant="outline" className="text-slate-600 border-slate-200" onClick={(e) => handleStatusChange(invoice.id, 'archived', e)}>
                                <Archive className="w-3.5 h-3.5 mr-1" /> Archiveren
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {filteredInvoices.length === 0 && (
          <div className="text-center py-12 bg-card rounded-lg border border-dashed">
            <FileSpreadsheet className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground">Geen aankoopfacturen gevonden</h3>
            <p className="text-muted-foreground mb-4">Er zijn nog geen aankoopfacturen of ze voldoen niet aan je zoekopdracht.</p>
            <Button onClick={simulatePeppolImport}>Simuleer Peppol Ontvangst</Button>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{editingInvoice ? 'Aankoopfactuur Bewerken' : 'Nieuwe Aankoopfactuur Inboeken'}</DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Leverancier Naam *</Label>
              <Input 
                value={formData.supplierName}
                onChange={e => setFormData({...formData, supplierName: e.target.value})}
                placeholder="Naam leverancier"
              />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>BTW Nummer</Label>
              <Input 
                value={formData.supplierVat}
                onChange={e => setFormData({...formData, supplierVat: e.target.value})}
                placeholder="BE0123456789"
              />
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label>Factuurnummer *</Label>
              <Input 
                value={formData.number}
                onChange={e => setFormData({...formData, number: e.target.value})}
              />
            </div>
            
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Factuurdatum *</Label>
              <Input 
                type="date"
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
              />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Vervaldatum *</Label>
              <Input 
                type="date"
                value={formData.dueDate}
                onChange={e => setFormData({...formData, dueDate: e.target.value})}
              />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Bedrag Excl. BTW *</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                <Input 
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={e => {
                    const amount = parseFloat(e.target.value) || 0;
                    setFormData({
                      ...formData, 
                      amount: e.target.value,
                      vatAmount: (amount * 0.21).toFixed(2)
                    });
                  }}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>BTW Bedrag</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                <Input 
                  type="number"
                  step="0.01"
                  value={formData.vatAmount}
                  onChange={e => setFormData({...formData, vatAmount: e.target.value})}
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Koppel aan Project</Label>
              <Select 
                value={formData.projectId} 
                onValueChange={(val) => {
                  // If project changes, reset order selection
                  setFormData({...formData, projectId: val, orderId: "none"});
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Kies een project" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Geen project</SelectItem>
                  {projects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Koppel aan Bestelbon</Label>
              <Select 
                value={formData.orderId} 
                onValueChange={(val) => setFormData({...formData, orderId: val})}
                disabled={formData.projectId === "none"}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.projectId === "none" ? "Kies eerst een project" : "Kies een bestelbon"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Geen bestelbon</SelectItem>
                  {orders
                    .filter(o => o.projectId === formData.projectId)
                    .map(o => (
                    <SelectItem key={o.id} value={o.id}>{o.number}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label>Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(val: any) => setFormData({...formData, status: val})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Kies status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">Nieuw (Peppol)</SelectItem>
                  <SelectItem value="booked">Ingeboekt</SelectItem>
                  <SelectItem value="paid">Betaald</SelectItem>
                  <SelectItem value="archived">Gearchiveerd</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Annuleren</Button>
            <Button onClick={handleSave}>Opslaan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </Layout>
  );
}
