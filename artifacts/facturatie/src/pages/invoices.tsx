import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Invoice, LineItem, Customer } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash, Printer, FileSpreadsheet, Send, CreditCard, Edit, CheckCircle2, Archive, FolderOpen, ChevronDown, ChevronUp, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useReactToPrint } from "react-to-print";
import { PrintableDocument } from "@/components/PrintableDocument";

// Helper function for conditional classes
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}

export default function Invoices() {
  const { invoices, customers, projects, updateInvoice, addInvoice } = useStore();
  const { toast } = useToast();
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
      const invoiceToEdit = invoices.find(i => i.id === editId);
      if (invoiceToEdit && !editingInvoice) {
        setEditingInvoice(invoiceToEdit);
        setExpandedId(editId);
      }
    }
  }, [invoices, window.location.search]);

  const handleStatusChange = (invoice: Invoice, status: Invoice['status']) => {
    updateInvoice(invoice.id, { status });
    toast({ title: "Status bijgewerkt", description: `Factuur ${invoice.number} gemarkeerd als ${status}.` });
  };

  const handleSendInvoice = (invoice: Invoice) => {
    updateInvoice(invoice.id, { status: 'sent' });
    toast({ title: "Factuur verzonden", description: `Factuur ${invoice.number} verzonden naar klant en Peppol.` });
  };

  const handleArchive = (invoice: Invoice) => {
    if (invoice.status !== 'paid') {
      toast({ title: "Niet mogelijk", description: "Enkel betaalde facturen kunnen gearchiveerd worden.", variant: "destructive" });
      return;
    }
    updateInvoice(invoice.id, { status: 'archived' });
    toast({ title: "Gearchiveerd", description: `Factuur ${invoice.number} is verplaatst naar het archief.` });
  };

  const handleCredit = (invoice: Invoice) => {
    const creditTotal = invoice.items.reduce((s, i) => s + (i.quantity * i.price), 0);
    const newInvoice = {
      customerId: invoice.customerId,
      orderId: invoice.orderId,
      workOrderId: invoice.workOrderId,
      projectId: invoice.projectId,
      date: new Date().toLocaleDateString('nl-BE'),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('nl-BE'),
      items: invoice.items.map(item => ({ ...item, description: `CREDITERING: ${item.description}`, price: -item.price })),
      status: 'draft' as const
    };
    addInvoice(newInvoice);
    toast({ title: "Creditfactuur aangemaakt", description: `Creditfactuur voor €${creditTotal.toFixed(2)} is als concept aangemaakt.` });
  };

  const addLineItem = () => {
    if (editingInvoice) {
      const newItem: LineItem = {
        id: Math.random().toString(36).substr(2, 9),
        description: "",
        quantity: 1,
        price: 0,
        vatRate: 21
      };
      setEditingInvoice({
        ...editingInvoice,
        items: [...editingInvoice.items, newItem]
      });
    }
  };

  const removeLineItem = (id: string) => {
    if (editingInvoice) {
      setEditingInvoice({
        ...editingInvoice,
        items: editingInvoice.items.filter(item => item.id !== id)
      });
    }
  };

  const updateLineItem = (id: string, field: keyof LineItem, value: any) => {
    if (editingInvoice) {
      setEditingInvoice({
        ...editingInvoice,
        items: editingInvoice.items.map(item => 
          item.id === id ? { ...item, [field]: value } : item
        )
      });
    }
  };

  const saveEdit = () => {
    if (editingInvoice) {
      updateInvoice(editingInvoice.id, editingInvoice);
      setEditingInvoice(null);
      toast({ title: "Opgeslagen", description: "Factuurwijzigingen zijn bewaard." });
    }
  };

  const activeInvoices = invoices.filter(i => i.status !== 'archived');
  const archivedInvoices = invoices.filter(i => i.status === 'archived');

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Facturen</h1>
          <p className="text-muted-foreground">Beheer uw facturatie, betalingen en archieven.</p>
        </div>
      </div>

      <Tabs defaultValue="active" className="mt-6">
        <TabsList>
          <TabsTrigger value="active" className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4" /> Actief
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2">
            <Archive className="h-4 w-4" /> Archief
          </TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-4 mt-4">
          {activeInvoices.map((invoice) => {
            const customer = customers.find(c => c.id === invoice.customerId);
            const total = invoice.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            const isExpanded = expandedId === invoice.id;
            
            return (
              <Card key={invoice.id} className={invoice.status === 'paid' ? 'border-emerald-200 bg-emerald-50/10 shadow-sm' : 'shadow-md border-primary/10'}>
                <CardHeader className={`pb-4 cursor-pointer transition-colors hover:bg-slate-50 ${isExpanded ? 'border-b bg-muted/10' : ''}`} onClick={() => setExpandedId(isExpanded ? null : invoice.id)}>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-600' : 'bg-primary/10 text-primary'
                      }`}>
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-xl">{invoice.number}</h3>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider",
                            invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                            invoice.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                            'bg-amber-100 text-amber-700'
                          )}>
                            {invoice.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <span className="flex items-center gap-1 font-medium text-slate-700"><User className="h-3 w-3" /> {customer?.name}</span>
                          {customer?.address && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="truncate max-w-[250px]" title={customer.address}>{customer.address}</span>
                            </>
                          )}
                          <span className="text-slate-300">•</span>
                          <span>Factuurdatum: {invoice.date}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 items-center" onClick={e => e.stopPropagation()}>
                      {!isExpanded && (
                        <Button variant="ghost" size="sm" className="text-slate-400" onClick={() => setExpandedId(invoice.id)}>
                          <ChevronDown className="h-5 w-5" />
                        </Button>
                      )}
                      {isExpanded && (
                        <Button variant="ghost" size="sm" className="text-slate-400" onClick={() => setExpandedId(null)}>
                          <ChevronUp className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                <CardContent className="p-6">
                  <div className="mb-6">
                    <Label className="text-xs uppercase text-muted-foreground font-bold tracking-wider mb-3 block">Gefactureerde Artikelen</Label>
                    <div className="space-y-2 bg-slate-50 p-4 rounded-xl border">
                      {invoice.items.map((item: LineItem) => (
                        <div key={item.id} className="flex justify-between items-center text-sm border-b border-slate-100 last:border-0 pb-2 last:pb-0">
                          <div className="flex-1">
                            <p className="font-medium text-slate-700">{item.description}</p>
                            <p className="text-xs text-muted-foreground">{item.quantity}x á € {item.price.toFixed(2)} (BTW: {item.vatRate}%)</p>
                          </div>
                          <div className="text-right font-bold text-slate-700">
                            € {(item.quantity * item.price).toFixed(2)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase text-muted-foreground">Totaalbedrag</Label>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-primary">€ {total.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">Excl. BTW</p>
                      </div>
                    </div>
                    <div className="space-y-1 text-right">
                      <Label className="text-[10px] uppercase text-muted-foreground">Vervaldatum</Label>
                      <p className={`text-sm font-medium ${
                        invoice.status !== 'paid' && new Date(invoice.dueDate.split('/').reverse().join('-')) < new Date() 
                        ? 'text-red-600' : ''
                      }`}>
                        {invoice.dueDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                      {invoice.status !== 'paid' && (
                        <Button variant="outline" size="sm" onClick={() => handleStatusChange(invoice, 'paid')} className="border-emerald-200 text-emerald-600 hover:bg-emerald-50">
                          <CheckCircle2 className="mr-2 h-4 w-4" /> Markeer als Betaald
                        </Button>
                      )}
                      
                      {invoice.status === 'paid' && (
                         <>
                           <Button variant="outline" size="sm" onClick={() => handleCredit(invoice)} className="border-orange-200 text-orange-600 hover:bg-orange-50">
                             <CreditCard className="mr-2 h-4 w-4" /> Creditering
                           </Button>
                           <Button variant="outline" size="sm" onClick={() => handleArchive(invoice)}>
                             <Archive className="mr-2 h-4 w-4" /> Archiveren
                           </Button>
                         </>
                      )}

                      <Dialog open={editingInvoice?.id === invoice.id} onOpenChange={(open) => !open && setEditingInvoice(null)}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => setEditingInvoice(invoice)} title="Bewerken">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Bewerk Factuur {invoice.number}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-6 py-4">
                            <div className="space-y-2">
                              <Label>Koppel aan Project</Label>
                              <Select 
                                value={editingInvoice?.projectId || "none"} 
                                onValueChange={(val) => setEditingInvoice(prev => prev ? {...prev, projectId: val === "none" ? undefined : val} : null)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Geen project gekoppeld" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">Geen project</SelectItem>
                                  {projects.filter(p => p.customerId === invoice.customerId).map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Factuurdatum</Label>
                                <Input 
                                  type="date" 
                                  value={editingInvoice?.date} 
                                  onChange={e => setEditingInvoice(prev => prev ? {...prev, date: e.target.value} : null)} 
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Vervaldatum</Label>
                                <Input 
                                  type="date" 
                                  value={editingInvoice?.dueDate} 
                                  onChange={e => setEditingInvoice(prev => prev ? {...prev, dueDate: e.target.value} : null)} 
                                />
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Factuurregels</h4>
                                <Button variant="outline" size="sm" onClick={addLineItem}>
                                  <Plus className="mr-2 h-4 w-4" /> Regel toevoegen
                                </Button>
                              </div>
                              
                              <div className="border rounded-xl overflow-hidden">
                                <Table>
                                  <TableHeader className="bg-muted/50">
                                    <TableRow>
                                      <TableHead className="w-[45%]">Omschrijving</TableHead>
                                      <TableHead className="w-[15%]">Aantal</TableHead>
                                      <TableHead className="w-[20%]">Prijs (€)</TableHead>
                                      <TableHead className="w-[10%] text-right">Totaal</TableHead>
                                      <TableHead className="w-[10%]"></TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {editingInvoice?.items.map((item) => (
                                      <TableRow key={item.id}>
                                        <TableCell className="p-2">
                                          <Input 
                                            value={item.description} 
                                            onChange={e => updateLineItem(item.id, 'description', e.target.value)}
                                            placeholder="Omschrijving"
                                          />
                                        </TableCell>
                                        <TableCell className="p-2">
                                          <Input 
                                            type="number" 
                                            value={item.quantity} 
                                            onChange={e => updateLineItem(item.id, 'quantity', Number(e.target.value))}
                                          />
                                        </TableCell>
                                        <TableCell className="p-2">
                                          <Input 
                                            type="number" 
                                            step="0.01"
                                            value={item.price} 
                                            onChange={e => updateLineItem(item.id, 'price', Number(e.target.value))}
                                          />
                                        </TableCell>
                                        <TableCell className="p-2 text-right font-medium">
                                          € {(item.quantity * item.price).toFixed(2)}
                                        </TableCell>
                                        <TableCell className="p-2 text-right">
                                          <Button variant="ghost" size="sm" onClick={() => removeLineItem(item.id)}>
                                            <Trash className="h-4 w-4 text-destructive" />
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          </div>
                          <DialogFooter className="gap-2">
                            <Button variant="ghost" onClick={() => setEditingInvoice(null)}>Annuleer</Button>
                            <Button onClick={saveEdit}>
                              <CheckCircle2 className="mr-2 h-4 w-4" /> Wijzigingen Opslaan
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <Button variant="secondary" size="sm" onClick={() => handleSendInvoice(invoice)}>
                        <Send className="mr-2 h-4 w-4" /> Peppol / Mail
                      </Button>
                      <PrintButton invoice={invoice} customer={customer!} />
                  </div>
                </CardContent>
                )}
              </Card>
            );
          })}
        </TabsContent>
        <TabsContent value="archived" className="space-y-4 mt-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-center gap-3 mb-4">
            <FolderOpen className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800 font-medium">Archiefmap: Alle betaalde en gearchiveerde facturen.</p>
          </div>
          {archivedInvoices.map((invoice) => {
            const customer = customers.find(c => c.id === invoice.customerId);
            const total = invoice.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            return (
              <Card key={invoice.id} className="opacity-75 shadow-none grayscale-[0.5]">
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700">{invoice.number}</h3>
                      <p className="text-sm text-muted-foreground">{customer?.name} • {invoice.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right mr-2">
                      <p className="font-bold">€ {total.toFixed(2)}</p>
                    </div>
                    <PrintButton invoice={invoice} customer={customer!} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>
    </Layout>
  );
}

function PrintButton({ invoice, customer }: { invoice: Invoice, customer: Customer }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Printer className="h-4 w-4" /></Button>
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
             type="Factuur"
             number={invoice.number}
             date={invoice.date}
             dueDate={invoice.dueDate}
             customer={customer}
             items={invoice.items}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}
