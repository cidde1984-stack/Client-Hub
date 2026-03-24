import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Quote, LineItem, Customer, Product } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash, Printer, FileText, ShoppingCart, Search, Archive, FolderOpen, Edit, ChevronDown, ChevronUp, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useReactToPrint } from "react-to-print";
import { PrintableDocument } from "@/components/PrintableDocument";
import { useLocation } from "wouter";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Quotes() {
  const { quotes, customers, products, projects, addQuote, addOrder, updateQuote } = useStore();
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Create Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [items, setItems] = useState<LineItem[]>([]);
  const [newItem, setNewItem] = useState<{description: string, quantity: number, price: number, vatRate: number, productId?: string}>({ description: "", quantity: 1, price: 0, vatRate: 21 });
  const [isProductPopoverOpen, setIsProductPopoverOpen] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
      const quoteToEdit = quotes.find(q => q.id === editId);
      if (quoteToEdit && !editingQuote) {
        setEditingQuote(quoteToEdit);
        setExpandedId(editId);
      }
    }
  }, [quotes, window.location.search]);

  const selectProduct = (product: Product) => {
    setNewItem({
      description: product.description,
      quantity: 1,
      price: product.price,
      vatRate: product.vatRate,
      productId: product.id
    });
    setIsProductPopoverOpen(false);
  };

  const addItem = () => {
    if (!newItem.description) return;
    setItems([...items, { ...newItem, id: Math.random().toString() }]);
    setNewItem({ description: "", quantity: 1, price: 0, vatRate: 21, productId: undefined });
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleCreate = () => {
    if (!selectedCustomerId) {
      toast({ title: "Fout", description: "Selecteer een klant.", variant: "destructive" });
      return;
    }
    if (items.length === 0) {
      toast({ title: "Fout", description: "Voeg minstens één item toe.", variant: "destructive" });
      return;
    }

    addQuote({
      customerId: selectedCustomerId,
      projectId: selectedProjectId || undefined,
      date: new Date().toLocaleDateString('nl-BE'),
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('nl-BE'),
      items: items,
      status: 'draft'
    });

    toast({ title: "Succes", description: "Offerte aangemaakt." });
    setIsCreating(false);
    setItems([]);
    setSelectedCustomerId("");
    setSelectedProjectId("");
  };

  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);

  const convertToOrder = (quote: Quote) => {
    addOrder({
      customerId: quote.customerId,
      quoteId: quote.id,
      projectId: quote.projectId,
      date: new Date().toLocaleDateString('nl-BE'),
      items: quote.items,
      status: 'pending'
    });
    updateQuote(quote.id, { status: 'ordered' });
    toast({ title: "Succes", description: "Bestelbon aangemaakt." });
    setLocation("/orders");
  };

  const handleArchive = (quote: Quote) => {
    updateQuote(quote.id, { status: 'archived' });
    toast({ title: "Gearchiveerd", description: `Offerte ${quote.number} is verplaatst naar het archief.` });
  };

  if (isCreating) {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    return (
      <Layout>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Nieuwe Offerte</h1>
          <Button variant="outline" onClick={() => setIsCreating(false)}>Annuleren</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle>Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Klant</Label>
                    <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer een klant" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Project (Optioneel)</Label>
                    <Select value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={!selectedCustomerId}>
                      <SelectTrigger>
                        <SelectValue placeholder={selectedCustomerId ? "Koppel aan project" : "Kies eerst een klant"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Geen project</SelectItem>
                        {projects.filter(p => p.customerId === selectedCustomerId).map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Artikelen</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-4 p-4 border rounded-lg bg-muted/20">
                  <div className="flex gap-4 items-end">
                    <div className="flex-1 space-y-1">
                      <Label>Snelzoeken Artikel</Label>
                      <Popover open={isProductPopoverOpen} onOpenChange={setIsProductPopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start text-left font-normal">
                            <Search className="mr-2 h-4 w-4" />
                            {newItem.description || "Zoek artikel..."}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Zoek op nummer of omschrijving..." />
                            <CommandList>
                              <CommandEmpty>Geen artikels gevonden.</CommandEmpty>
                              <CommandGroup>
                                {products.map((p) => (
                                  <CommandItem
                                    key={p.id}
                                    value={`${p.sku} ${p.description}`}
                                    onSelect={() => selectProduct(p)}
                                  >
                                    <div className="flex flex-col">
                                      <span className="font-bold">{p.sku}</span>
                                      <span className="text-xs text-muted-foreground">{p.description}</span>
                                    </div>
                                    <span className="ml-auto font-mono">€ {p.price.toFixed(2)}</span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5 space-y-1">
                      <Label>Omschrijving (Manueel)</Label>
                      <Input 
                        value={newItem.description} 
                        onChange={e => setNewItem({...newItem, description: e.target.value})}
                        placeholder="Of typ hier zelf..."
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Aantal</Label>
                      <Input 
                        type="number" 
                        value={newItem.quantity} 
                        onChange={e => setNewItem({...newItem, quantity: Number(e.target.value)})}
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Prijs</Label>
                      <Input 
                        type="number" 
                        value={newItem.price} 
                        onChange={e => setNewItem({...newItem, price: Number(e.target.value)})}
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>BTW %</Label>
                      <Input 
                        type="number" 
                        value={newItem.vatRate} 
                        onChange={e => setNewItem({...newItem, vatRate: Number(e.target.value)})}
                      />
                    </div>
                    <div className="col-span-1">
                      <Button onClick={addItem} size="icon" className="w-full"><Plus className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Omschrijving</TableHead>
                      <TableHead className="text-right">Aantal</TableHead>
                      <TableHead className="text-right">Prijs</TableHead>
                      <TableHead className="text-right">BTW</TableHead>
                      <TableHead className="text-right">Totaal</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">€ {item.price.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{item.vatRate}%</TableCell>
                        <TableCell className="text-right">€ {(item.quantity * item.price).toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)}>
                            <Trash className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="flex justify-end pt-4 border-t">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Totaal (excl. BTW)</p>
                    <p className="text-2xl font-bold">€ {total.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Button onClick={handleCreate} className="w-full h-12 text-lg">Offerte Aanmaken</Button>
          </div>
        </div>
      </Layout>
    );
  }

  const activeQuotes = quotes.filter(q => q.status !== 'archived');
  const archivedQuotes = quotes.filter(q => q.status === 'archived');

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Offertes</h1>
          <p className="text-muted-foreground">Beheer al uw offertes en archieven.</p>
        </div>
        <Button onClick={() => setIsCreating(true)}><Plus className="mr-2 h-4 w-4" /> Nieuwe Offerte</Button>
      </div>

      <Tabs defaultValue="active" className="mt-6">
        <TabsList>
          <TabsTrigger value="active" className="flex items-center gap-2">
            <FileText className="h-4 w-4" /> Actief
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2">
            <Archive className="h-4 w-4" /> Archief
          </TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-4 mt-4">
          {activeQuotes.map((quote) => {
            const customer = customers.find(c => c.id === quote.customerId);
            const total = quote.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            const isExpanded = expandedId === quote.id;
            
            return (
              <Card key={quote.id} className="shadow-md border-primary/10">
                <CardHeader className={`pb-4 cursor-pointer transition-colors hover:bg-slate-50 ${isExpanded ? 'border-b bg-muted/10' : ''}`} onClick={() => setExpandedId(isExpanded ? null : quote.id)}>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary/10 rounded-xl text-primary">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-xl">{quote.number}</h3>
                          {quote.status === 'ordered' ? (
                            <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold uppercase tracking-wider">Besteld</span>
                          ) : (
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold uppercase tracking-wider">Concept</span>
                          )}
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
                          <span>Datum: {quote.date}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 items-center" onClick={e => e.stopPropagation()}>
                      {!isExpanded && (
                        <Button variant="ghost" size="sm" className="text-slate-400" onClick={() => setExpandedId(quote.id)}>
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
                    <Label className="text-xs uppercase text-muted-foreground font-bold tracking-wider mb-3 block">Artikelen op deze offerte</Label>
                    <div className="space-y-2 bg-slate-50 p-4 rounded-xl border">
                      {quote.items.map((item: LineItem) => (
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
                      <Label className="text-[10px] uppercase text-muted-foreground">Geldig tot</Label>
                      <p className="text-sm font-medium">{quote.validUntil}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                      {quote.status !== 'ordered' && (
                        <Button variant="secondary" onClick={() => convertToOrder(quote)}>
                          <ShoppingCart className="mr-2 h-4 w-4" /> Zet om naar Bestelbon
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setEditingQuote(quote)} title="Bewerken">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" onClick={() => handleArchive(quote)}>
                        <Archive className="mr-2 h-4 w-4" /> Archiveren
                      </Button>
                      {customer && <PrintButton quote={quote} customer={customer} />}
                  </div>
                </CardContent>
                )}
              </Card>
            );
          })}
          {activeQuotes.length === 0 && (
            <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
              Geen actieve offertes.
            </div>
          )}
        </TabsContent>
        <TabsContent value="archived" className="space-y-4 mt-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-center gap-3 mb-4">
            <FolderOpen className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800 font-medium">Archiefmap: Alle gearchiveerde offertes.</p>
          </div>
          {archivedQuotes.map((quote) => {
            const customer = customers.find(c => c.id === quote.customerId);
            const total = quote.items.reduce((s, i) => s + (i.quantity * i.price), 0);
            return (
              <Card key={quote.id} className="opacity-75 shadow-none grayscale-[0.5]">
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700">{quote.number}</h3>
                      <p className="text-sm text-muted-foreground">{customer?.name} • {quote.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right mr-2">
                      <p className="font-bold">€ {total.toFixed(2)}</p>
                    </div>
                    {customer && <PrintButton quote={quote} customer={customer} />}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {archivedQuotes.length === 0 && (
            <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
              Het archief is nog leeg.
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingQuote} onOpenChange={(open) => !open && setEditingQuote(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Offerte {editingQuote?.number} Bewerken</DialogTitle>
          </DialogHeader>
          {editingQuote && (
            <div className="space-y-6 max-h-[70vh] overflow-y-auto py-4">
              <div className="space-y-2">
                <Label>Koppel aan Project</Label>
                <Select 
                  value={editingQuote.projectId || "none"} 
                  onValueChange={(val) => setEditingQuote({ ...editingQuote, projectId: val === "none" ? undefined : val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Geen project gekoppeld" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Geen project</SelectItem>
                    {projects.filter(p => p.customerId === editingQuote.customerId).map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {editingQuote.items.map((item, idx) => (
                <div key={item.id} className="p-4 border rounded-lg space-y-3">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase">Omschrijving</Label>
                    <Input 
                      value={item.description}
                      onChange={(e) => {
                        const updated = [...editingQuote.items];
                        updated[idx].description = e.target.value;
                        setEditingQuote({ ...editingQuote, items: updated });
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs font-bold uppercase">Aantal</Label>
                      <Input 
                        type="number"
                        value={item.quantity}
                        onChange={(e) => {
                          const updated = [...editingQuote.items];
                          updated[idx].quantity = Number(e.target.value);
                          setEditingQuote({ ...editingQuote, items: updated });
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold uppercase">Prijs</Label>
                      <Input 
                        type="number"
                        step="0.01"
                        value={item.price}
                        onChange={(e) => {
                          const updated = [...editingQuote.items];
                          updated[idx].price = Number(e.target.value);
                          setEditingQuote({ ...editingQuote, items: updated });
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold uppercase">Totaal</Label>
                      <p className="h-10 flex items-center font-bold">€ {(item.quantity * item.price).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingQuote(null)}>Annuleer</Button>
            <Button onClick={() => {
              if (editingQuote) {
                updateQuote(editingQuote.id, { items: editingQuote.items, projectId: editingQuote.projectId });
                toast({ title: "Opgeslagen", description: `Offerte ${editingQuote.number} is bijgewerkt.` });
                setEditingQuote(null);
              }
            }}>Opslaan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function PrintButton({ quote, customer }: { quote: Quote, customer: Customer }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon"><Printer className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>PDF Voorbeeld - {quote.number}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-4">
          <Button onClick={() => handlePrint()} className="shadow-lg shadow-primary/20">Sla op als PDF / Print</Button>
        </div>
        <div className="border shadow-sm p-4 bg-white">
           <PrintableDocument 
             ref={componentRef}
             type="Offerte"
             number={quote.number}
             date={quote.date}
             dueDate={quote.validUntil}
             customer={customer}
             items={quote.items}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}
