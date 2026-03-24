import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useStore, WorkOrder, Customer, LineItem, Technician, TodoItem } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Printer, Wrench, Send, Camera, FileSpreadsheet, CheckCircle2, PenTool, Phone, Mail, User, Clock, Calendar, Archive, Plus, Trash, FolderOpen, FileText, Search, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useReactToPrint } from "react-to-print";
import { PrintableDocument } from "@/components/PrintableDocument";
import { useLocation } from "wouter";
import SignatureCanvas from "react-signature-canvas";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function WorkOrders() {
  const { workOrders, customers, technicians, projects, updateWorkOrder, addInvoice, getOrder } = useStore();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signerType, setSignerType] = useState<'customer' | 'technician'>('customer');
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [photoUploadId, setPhotoUploadId] = useState<string | null>(null);
  const sigPad = useRef<SignatureCanvas>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reschedule state
  const [newDate, setNewDate] = useState("");
  const [newTechId, setNewTechId] = useState("");

  // Todo state
  const [newTodo, setNewTodo] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId && !editingId) {
      setEditingId(editId);
      setExpandedId(editId);
    }
  }, [window.location.search]);

  const handleSaveWork = (wo: WorkOrder) => {
    updateWorkOrder(wo.id, { ...wo, status: 'completed' });
    setEditingId(null);
    toast({ title: "Opgeslagen", description: "Werkorder is bijgewerkt en uren zijn geregistreerd." });
  };

  const handleReschedule = (wo: WorkOrder) => {
    if (!newDate || !newTechId) {
      toast({ title: "Fout", description: "Vul alle velden in.", variant: "destructive" });
      return;
    }

    const tech = technicians.find(t => t.id === newTechId);
    if (!tech) return;

    updateWorkOrder(wo.id, {
      scheduledDate: newDate,
      technicianId: tech.id,
      technicianName: tech.name,
      status: 'scheduled' // Reset status if it was completed but needed reschedule
    });

    toast({ 
      title: "Planning Gewijzigd", 
      description: `Werkorder ${wo.number} is verplaatst naar ${newDate}. Melding verzonden naar technieker ${tech.name}.` 
    });

    setReschedulingId(null);
    setNewDate("");
    setNewTechId("");
  };

  const handleSendToClient = (wo: WorkOrder) => {
    updateWorkOrder(wo.id, { status: 'sent' });
    toast({ title: "Verzonden", description: `Werkorder ${wo.number} is verzonden naar de klant.` });
  };

  const handleSendToOffice = (wo: WorkOrder) => {
    toast({ title: "Verzonden", description: `Werkorder ${wo.number} is verzonden naar adzenti.tw@gmail.com.` });
  };

  const handleArchive = (wo: WorkOrder) => {
    updateWorkOrder(wo.id, { status: 'archived' });
    toast({ title: "Gearchiveerd", description: `Werkorder ${wo.number} is verplaatst naar het archief.` });
  };

  const clearSignature = () => {
    sigPad.current?.clear();
  };

  const saveSignature = (woId: string) => {
    if (sigPad.current?.isEmpty()) {
      toast({ title: "Fout", description: "Gelieve eerst te handtekenen.", variant: "destructive" });
      return;
    }
    const signatureDataUrl = sigPad.current?.getCanvas().toDataURL('image/png');
    
    if (signerType === 'customer') {
      updateWorkOrder(woId, { status: 'completed', customerSignature: signatureDataUrl });
      toast({ title: "Ondertekend", description: "Het werkorder is digitaal ondertekend door de klant." });
    } else {
      updateWorkOrder(woId, { technicianSignature: signatureDataUrl });
      toast({ title: "Ondertekend", description: "Het werkorder is digitaal ondertekend door de technieker." });
    }
    
    setSigningId(null);
  };

  const addTodo = (wo: WorkOrder) => {
    if (!newTodo) return;
    const todos = wo.todos || [];
    const updated = [...todos, { id: Math.random().toString(), description: newTodo, completed: false }];
    updateWorkOrder(wo.id, { todos: updated });
    setNewTodo("");
  };

  const toggleTodo = (wo: WorkOrder, todoId: string) => {
    const updated = wo.todos?.map(t => t.id === todoId ? { ...t, completed: !t.completed } : t);
    updateWorkOrder(wo.id, { todos: updated });
  };

  const deleteTodo = (wo: WorkOrder, todoId: string) => {
    const updated = wo.todos?.filter(t => t.id !== todoId);
    updateWorkOrder(wo.id, { todos: updated });
  };

  const handlePhotoUpload = (wo: WorkOrder, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileCount = files.length;
    const mockPhotoUrls = Array.from(files).map((file, index) => {
      return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23E2E8F0' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' font-size='14' fill='%23475569' text-anchor='middle' dominant-baseline='middle'%3E${file.name}%3C/text%3E%3C/svg%3E`;
    });

    const updatedPhotos = [...wo.photos, ...mockPhotoUrls];
    updateWorkOrder(wo.id, { photos: updatedPhotos });
    toast({ title: "Foto('s) toegevoegd", description: `${fileCount} foto('s) zijn opgeslagen aan het werkorder.` });

    setPhotoUploadId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleInvoice = (wo: WorkOrder) => {
    const order = getOrder(wo.orderId);
    if (!order) return;

    const items = [...order.items];
    if (wo.hoursWorked && wo.hoursWorked > 0) {
      items.push({
        id: 'hours-' + wo.id,
        description: `Werkuren technieker (${wo.technicianName})`,
        quantity: wo.hoursWorked,
        price: 55
      });
    }

    addInvoice({
      customerId: wo.customerId,
      workOrderId: wo.id,
      orderId: wo.orderId,
      projectId: wo.projectId,
      date: new Date().toLocaleDateString('nl-BE'),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('nl-BE'),
      items: items,
      status: 'draft'
    });
    
    updateWorkOrder(wo.id, { status: 'invoiced' });
    toast({ title: "Gefactureerd", description: "Factuur concept is aangemaakt inclusief werkuren." });
    setLocation("/invoices");
  };

  // Search state
  const [searchTerm, setSearchTerm] = useState("");

  const activeWorkOrders = workOrders.filter(wo => {
    if (wo.status === 'archived') return false;
    if (!searchTerm) return true;
    
    const customer = customers.find(c => c.id === wo.customerId);
    const searchLower = searchTerm.toLowerCase();
    
    return (
      wo.number.toLowerCase().includes(searchLower) ||
      (customer?.name.toLowerCase().includes(searchLower)) ||
      (customer?.address?.toLowerCase().includes(searchLower))
    );
  });
  
  const archivedWorkOrders = workOrders.filter(wo => {
    if (wo.status !== 'archived') return false;
    if (!searchTerm) return true;
    
    const customer = customers.find(c => c.id === wo.customerId);
    const searchLower = searchTerm.toLowerCase();
    
    return (
      wo.number.toLowerCase().includes(searchLower) ||
      (customer?.name.toLowerCase().includes(searchLower)) ||
      (customer?.address?.toLowerCase().includes(searchLower))
    );
  });

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Werkorders</h1>
          <p className="text-muted-foreground">Beheer uitvoering, to-do's en archieven.</p>
        </div>
      </div>

      <div className="relative mt-6 mb-6 max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Zoek op nummer, naam klant of adres..." 
          className="pl-9"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Tabs defaultValue="active" className="mt-6">
        <TabsList>
          <TabsTrigger value="active" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" /> Actief
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2">
            <Archive className="h-4 w-4" /> Archief
          </TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-6 mt-4">
          {activeWorkOrders.map((wo) => {
            const customer = customers.find(c => c.id === wo.customerId);
            const order = getOrder(wo.orderId);
            const isEditing = editingId === wo.id;
            const hasPendingTodos = wo.todos?.some(t => !t.completed);
            
            const isExpanded = expandedId === wo.id || isEditing;
            
            return (
              <Card key={wo.id} className={wo.status === 'invoiced' ? 'opacity-85 shadow-none border-dashed' : 'shadow-md border-primary/10'}>
                <CardHeader className={`pb-4 cursor-pointer transition-colors hover:bg-slate-50 ${isExpanded ? 'border-b bg-muted/10' : ''}`} onClick={() => !isEditing && setExpandedId(isExpanded ? null : wo.id)}>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary/10 rounded-xl text-primary">
                        <Wrench className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-xl">{wo.number}</CardTitle>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            wo.status === 'invoiced' ? 'bg-slate-200 text-slate-700' :
                            wo.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                            wo.status === 'completed' ? 'bg-green-100 text-green-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {wo.status}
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
                          <span>Plan: {wo.scheduledDate}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 items-center" onClick={e => e.stopPropagation()}>
                      {!isExpanded && (
                        <Button variant="ghost" size="sm" className="text-slate-400" onClick={() => setExpandedId(wo.id)}>
                          <ChevronDown className="h-5 w-5" />
                        </Button>
                      )}
                      {isExpanded && (
                        <Button variant="ghost" size="sm" className="text-slate-400" onClick={() => { setExpandedId(null); setEditingId(null); }}>
                          <ChevronUp className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent className="p-6">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {/* Customer & Checklist */}
                    <div className="space-y-4">
                      <div className="p-4 bg-muted/20 rounded-xl border border-border/50">
                        <div className="flex items-center gap-2 mb-4">
                          <User className="h-4 w-4 text-primary" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Klantgegevens</h4>
                        </div>
                        <div className="space-y-2 text-sm">
                          <p className="font-bold text-base">{customer?.name}</p>
                          <p className="text-muted-foreground">{customer?.address}</p>
                          <div className="pt-2 border-t mt-2 space-y-1 text-xs">
                            <p className="flex items-center gap-2"><Phone className="h-3 w-3" /> {customer?.phone}</p>
                            <p className="flex items-center gap-2"><Mail className="h-3 w-3" /> {customer?.email}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <Label className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Checklist (Bestelbon Items)</Label>
                        <div className="space-y-2 bg-slate-50 p-4 rounded-xl border">
                          {order?.items.map((item: LineItem) => (
                            <div key={item.id} className="flex items-center space-x-3">
                              <Checkbox id={`item-${wo.id}-${item.id}`} />
                              <label htmlFor={`item-${wo.id}-${item.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1">
                                {item.description} ({item.quantity}x)
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Execution & To Do */}
                    <div className="space-y-6">
                      <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                        <div className="flex items-center gap-2 mb-3">
                          <Clock className="h-4 w-4 text-primary" />
                          <Label className="text-sm font-bold text-primary uppercase tracking-wide">Uitvoering</Label>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase text-muted-foreground">Uren</Label>
                            {isEditing ? (
                              <Input 
                                type="number" 
                                step="0.5"
                                value={wo.hoursWorked || 0} 
                                onChange={e => updateWorkOrder(wo.id, { hoursWorked: Number(e.target.value) })} 
                                className="h-8"
                              />
                            ) : (
                              <p className="text-xl font-bold">{wo.hoursWorked || 0} u</p>
                            )}
                          </div>
                          <div className="space-y-1 text-right">
                            <Label className="text-[10px] uppercase text-muted-foreground block">Technieker</Label>
                            <p className="font-medium text-xs">{wo.technicianName}</p>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="space-y-1 mt-4">
                            <Label className="text-[10px] uppercase text-muted-foreground">Koppel aan Project</Label>
                            <Select 
                              value={wo.projectId || "none"} 
                              onValueChange={(val) => updateWorkOrder(wo.id, { projectId: val === "none" ? undefined : val })}
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Geen project gekoppeld" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Geen project</SelectItem>
                                {projects.filter(p => p.customerId === wo.customerId).map(p => (
                                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs font-bold uppercase text-muted-foreground">To Do / Nog te doen</Label>
                        </div>
                        <div className="space-y-2 bg-slate-50 p-4 rounded-xl border">
                          {wo.todos?.map((todo) => (
                            <div key={todo.id} className="flex items-center gap-2 group">
                              <Checkbox checked={todo.completed} onCheckedChange={() => toggleTodo(wo, todo.id)} />
                              <span className={`text-sm flex-1 ${todo.completed ? 'line-through text-muted-foreground' : ''}`}>{todo.description}</span>
                              <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deleteTodo(wo, todo.id)}>
                                <Trash className="h-3 w-3 text-destructive" />
                              </Button>
                            </div>
                          ))}
                          <div className="flex gap-2 mt-2">
                            <Input 
                              placeholder="Nieuwe taak..." 
                              value={newTodo} 
                              onChange={e => setNewTodo(e.target.value)}
                              className="h-8 text-xs"
                              onKeyDown={e => e.key === 'Enter' && addTodo(wo)}
                            />
                            <Button size="icon" className="h-8 w-8" onClick={() => addTodo(wo)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase text-muted-foreground">Uitgevoerde Werken</Label>
                        {isEditing ? (
                          <Textarea 
                            value={wo.performedWork} 
                            onChange={e => updateWorkOrder(wo.id, { performedWork: e.target.value })} 
                            placeholder="Beschrijf wat er is gedaan..."
                            className="bg-background text-sm"
                          />
                        ) : (
                          <div className="text-xs p-3 bg-slate-50 rounded-xl italic whitespace-pre-wrap min-h-[60px] border border-slate-100">
                            {wo.performedWork || "Geen omschrijving."}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions & Feedback */}
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase text-muted-foreground">Foto's & Feedback</Label>
                        <div className="grid grid-cols-4 gap-1">
                          {wo.photos.map((p, i) => (
                            <div key={i} className="aspect-square bg-slate-200 rounded relative group overflow-hidden border">
                              <img src={p} alt="Work photo" className="object-cover w-full h-full" />
                            </div>
                          ))}
                          <Dialog open={photoUploadId === wo.id} onOpenChange={(open) => setPhotoUploadId(open ? wo.id : null)}>
                            <DialogTrigger asChild>
                              <button className="aspect-square border border-dashed rounded flex flex-col items-center justify-center text-muted-foreground hover:bg-muted transition-colors">
                                <Camera className="h-4 w-4" />
                              </button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Foto's Toevoegen</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:bg-muted transition-colors"
                                  onClick={() => fileInputRef.current?.click()}>
                                  <Camera className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                                  <p className="text-sm font-medium">Klik om foto's te selecteren</p>
                                  <p className="text-xs text-muted-foreground">of sleep foto's hier naartoe</p>
                                </div>
                                <input 
                                  ref={fileInputRef}
                                  type="file" 
                                  multiple
                                  accept="image/*"
                                  onChange={(e) => handlePhotoUpload(wo, e)}
                                  style={{display: 'none'}}
                                />
                              </div>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setPhotoUploadId(null)}>Annuleer</Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                        <Textarea 
                          value={wo.commentsForCustomer} 
                          onChange={e => updateWorkOrder(wo.id, { commentsForCustomer: e.target.value })} 
                          placeholder="Bericht aan de klant..."
                          className="bg-background text-xs"
                          rows={2}
                        />
                      </div>

                      <div className="flex flex-col gap-2 pt-4 border-t">
                        {isEditing ? (
                          <Button className="w-full h-11" onClick={() => handleSaveWork(wo)}>
                            <CheckCircle2 className="mr-2 h-5 w-5" /> Opslaan
                          </Button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2 w-full">
                            <Button variant="outline" size="sm" onClick={() => setEditingId(wo.id)} title="Bewerken"><PenTool className="h-4 w-4" /></Button>
                            
                            {(wo.status === 'pending' || wo.status === 'scheduled') && (
                              <Dialog open={reschedulingId === wo.id} onOpenChange={(open) => setReschedulingId(open ? wo.id : null)}>
                                <DialogTrigger asChild>
                                  <Button variant="secondary" size="sm">
                                    <Calendar className="mr-2 h-4 w-4" /> {wo.status === 'pending' ? 'Inplannen' : 'Verplaatsen'}
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Werkorder {wo.status === 'pending' ? 'Inplannen' : 'Verplaatsen'}</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label>Datum uitvoering</Label>
                                      <Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Technieker</Label>
                                      <Select value={newTechId} onValueChange={setNewTechId}>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Selecteer technieker" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {technicians.map(t => (
                                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <Button className="w-full" onClick={() => handleReschedule(wo)}>
                                      <Calendar className="mr-2 h-4 w-4" /> Opslaan
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            )}

                            <Dialog open={signingId === wo.id} onOpenChange={(open) => {
                              setSigningId(open ? wo.id : null);
                              if (open) setSignerType('customer');
                            }}>
                              <DialogTrigger asChild>
                                <Button variant="secondary" size="sm">
                                  <PenTool className="mr-2 h-4 w-4" /> Signeren
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                  <DialogTitle>Handtekening</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div className="flex gap-2">
                                    <Button 
                                      variant={signerType === 'customer' ? 'default' : 'outline'} 
                                      onClick={() => setSignerType('customer')}
                                      className="flex-1"
                                    >
                                      Klant
                                    </Button>
                                    <Button 
                                      variant={signerType === 'technician' ? 'default' : 'outline'} 
                                      onClick={() => setSignerType('technician')}
                                      className="flex-1"
                                    >
                                      Technieker
                                    </Button>
                                  </div>
                                  <div className="border-2 border-slate-200 rounded-lg bg-white p-2">
                                    <SignatureCanvas 
                                      ref={sigPad}
                                      penColor='black'
                                      canvasProps={{width: 400, height: 200, className: 'sigCanvas'}} 
                                    />
                                  </div>
                                </div>
                                <DialogFooter className="flex justify-between pt-4">
                                  <Button variant="ghost" onClick={clearSignature}>Wissen</Button>
                                  <Button onClick={() => saveSignature(wo.id)}>Opslaan</Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                            <Button variant="secondary" size="sm" onClick={() => handleSendToClient(wo)}>
                              <Send className="mr-2 h-4 w-4" /> Klant
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => handleSendToOffice(wo)}>
                              <Send className="mr-2 h-4 w-4" /> Office
                            </Button>
                            <PrintButton workOrder={wo} customer={customer!} items={order?.items} />
                            {wo.status === 'invoiced' ? (
                               <Button variant="outline" size="sm" onClick={() => handleArchive(wo)} className="bg-slate-50">
                                 <Archive className="mr-2 h-4 w-4" /> Archiveren
                               </Button>
                            ) : (
                               <Button variant="default" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleInvoice(wo)} title="Factureren">
                                 <FileSpreadsheet className="h-4 w-4" />
                               </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
                )}
              </Card>
            );
          })}
          {activeWorkOrders.length === 0 && (
            <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
              Geen actieve werkorders.
            </div>
          )}
        </TabsContent>
        <TabsContent value="archived" className="space-y-4 mt-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-center gap-3 mb-4">
            <FolderOpen className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800 font-medium">Archiefmap: Alle voltooide en gefactureerde werkorders.</p>
          </div>
          {archivedWorkOrders.map((wo) => {
            const customer = customers.find(c => c.id === wo.customerId);
            return (
              <Card key={wo.id} className="opacity-75 shadow-none grayscale-[0.5]">
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <Wrench className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700">{wo.number}</h3>
                      <p className="text-sm text-muted-foreground">{customer?.name} • {wo.scheduledDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold uppercase text-emerald-600">Gefactureerd & Gearchiveerd</span>
                    <PrintButton workOrder={wo} customer={customer!} />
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

function PrintButton({ workOrder, customer, items }: { workOrder: WorkOrder, customer: Customer, items?: LineItem[] }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="justify-center"><Printer className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>PDF Voorbeeld - {workOrder.number}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-4">
          <Button onClick={() => handlePrint()} className="shadow-lg shadow-primary/20">Sla op als PDF / Print</Button>
        </div>
        <div className="border shadow-2xl p-4 bg-white">
           <PrintableDocument 
             ref={componentRef}
             type="Werkorder"
             number={workOrder.number}
             date={workOrder.date}
             customer={customer}
             items={items}
             technician={workOrder.technicianName}
             performedWork={workOrder.performedWork}
             comments={workOrder.commentsForCustomer}
             customerSignature={workOrder.customerSignature}
             technicianSignature={workOrder.technicianSignature}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}
