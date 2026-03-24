import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Project, Customer } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Folder, Search, Plus, Archive, ChevronRight, FileText, ShoppingCart, Wrench, DollarSign, ExternalLink, Edit2, CheckCircle2, Printer, Edit, StickyNote, Lock, Receipt } from "lucide-react";
import { useLocation } from "wouter";
import { useReactToPrint } from "react-to-print";
import { PrintableDocument } from "@/components/PrintableDocument";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function DocumentPreviewDialog({ doc, type, customer }: { doc: any, type: string, customer: Customer }) {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-primary font-bold">
          Bekijk {type}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>PDF Voorbeeld - {doc.number}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-4">
          <Button onClick={() => handlePrint()} className="shadow-lg shadow-primary/20">Sla op als PDF / Print</Button>
        </div>
        <div className="border shadow-sm p-4 bg-white">
           <PrintableDocument 
             ref={componentRef}
             type={type as any}
             number={doc.number}
             date={doc.date}
             dueDate={doc.validUntil || doc.dueDate}
             customer={type === 'Aankoopfactuur' ? { name: doc.supplierName, vatNumber: doc.supplierVat } : customer}
             items={doc.items}
             amount={doc.amount}
             vatAmount={doc.vatAmount}
             totalAmount={doc.totalAmount}
             technician={doc.technicianName}
             performedWork={doc.performedWork}
             comments={doc.commentsForCustomer}
             photos={doc.photos}
           />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Projects() {
  const { projects, customers, quotes, orders, workOrders, invoices, purchaseInvoices, addProject, updateProject } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [, setLocation] = useLocation();

  const [isNotesOpen, setIsNotesOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projectId = params.get('id');
    if (projectId && !selectedProject) {
      const projectToOpen = projects.find(p => p.id === projectId);
      if (projectToOpen) {
        setSelectedProject(projectToOpen);
      }
    }
  }, [projects, window.location.search]);
  
  // Form State
  const [newProject, setNewProject] = useState({
    name: "",
    customerId: "",
    description: "",
  });

  const handleCreate = () => {
    if (!newProject.name || !newProject.customerId) return;
    
    addProject({
      ...newProject,
      status: 'active',
      date: new Date().toLocaleDateString('nl-BE'),
    });
    
    setIsCreating(false);
    setNewProject({ name: "", customerId: "", description: "" });
  };

  const getProjectDocuments = (projectId: string) => {
    return {
      quotes: quotes.filter(q => q.projectId === projectId),
      orders: orders.filter(o => o.projectId === projectId),
      workOrders: workOrders.filter(wo => wo.projectId === projectId),
      invoices: invoices.filter(i => i.projectId === projectId),
      purchaseInvoices: purchaseInvoices.filter(pi => pi.projectId === projectId),
    };
  };

  const filtered = projects.filter(p => {
    if (!searchTerm) return true;
    const customer = customers.find(c => c.id === p.customerId);
    const searchLower = searchTerm.toLowerCase();
    return (
      p.name.toLowerCase().includes(searchLower) ||
      (p.description && p.description.toLowerCase().includes(searchLower)) ||
      customer?.name.toLowerCase().includes(searchLower) ||
      customer?.id.toLowerCase().includes(searchLower) // allow searching by customer id/number
    );
  });

  const activeProjects = filtered.filter(p => p.status === 'active');
  const completedProjects = filtered.filter(p => p.status === 'completed');
  const archivedProjects = filtered.filter(p => p.status === 'archived');

  const handleCloseProject = (project: Project) => {
    updateProject(project.id, { ...project, status: 'completed' });
    setSelectedProject(null);
  };

  const handleReopenProject = (project: Project) => {
    updateProject(project.id, { ...project, status: 'active' });
    setSelectedProject(null);
  };

  const handleArchiveProject = (project: Project) => {
    updateProject(project.id, { ...project, status: 'archived' });
    setSelectedProject(null);
  };

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projecten</h1>
          <p className="text-muted-foreground">Bundel offertes, bestelbonnen en facturen per project.</p>
        </div>
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Nieuw Project</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nieuw Project Aanmaken</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Klant *</Label>
                <Select value={newProject.customerId} onValueChange={(val) => setNewProject({...newProject, customerId: val})}>
                  <SelectTrigger><SelectValue placeholder="Kies een klant" /></SelectTrigger>
                  <SelectContent>
                    {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Projectnaam *</Label>
                <Input value={newProject.name} onChange={e => setNewProject({...newProject, name: e.target.value})} placeholder="bv. Renovatie badkamer" />
              </div>
              <div className="space-y-2">
                <Label>Omschrijving</Label>
                <Textarea value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} placeholder="Korte omschrijving..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsCreating(false)}>Annuleren</Button>
              <Button onClick={handleCreate} disabled={!newProject.name || !newProject.customerId}>Aanmaken</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative mt-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Zoek op projectnaam of klant..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 max-w-md"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
        {filtered.map((project) => {
          const customer = customers.find(c => c.id === project.customerId);
          const docs = getProjectDocuments(project.id);
          const totalDocs = docs.quotes.length + docs.orders.length + docs.workOrders.length + docs.invoices.length;

          return (
            <Card key={project.id} className="hover:shadow-md transition-shadow cursor-pointer border-slate-200" onClick={() => setSelectedProject(project)}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${project.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : project.status === 'archived' ? 'bg-slate-200 text-slate-500' : 'bg-primary/10 text-primary'}`}>
                      <Folder className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg leading-tight">{project.name}</h3>
                      <p className="text-sm text-muted-foreground">{customer?.name}</p>
                    </div>
                  </div>
                </div>
                
                <p className="text-sm text-slate-600 line-clamp-2 min-h-[40px] mb-6">
                  {project.description || "Geen omschrijving"}
                </p>

                <div className="grid grid-cols-4 gap-2 pt-4 border-t text-center">
                  <div className="flex flex-col items-center">
                    <FileText className="h-4 w-4 text-blue-500 mb-1" />
                    <span className="text-xs font-bold">{docs.quotes.length}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <ShoppingCart className="h-4 w-4 text-amber-500 mb-1" />
                    <span className="text-xs font-bold">{docs.orders.length}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Wrench className="h-4 w-4 text-purple-500 mb-1" />
                    <span className="text-xs font-bold">{docs.workOrders.length}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <DollarSign className="h-4 w-4 text-green-500 mb-1" />
                    <span className="text-xs font-bold">{docs.invoices.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={!!selectedProject} onOpenChange={(open) => !open && setSelectedProject(null)}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden p-0 rounded-2xl border-none">
          <div className="bg-slate-900 p-8 text-white">
            <DialogHeader>
              <div className="flex items-center gap-3 mb-2">
                <Folder className={`h-5 w-5 ${selectedProject?.status === 'completed' ? 'text-emerald-500' : selectedProject?.status === 'archived' ? 'text-slate-500' : 'text-primary'}`} />
                <span className="text-primary font-bold uppercase tracking-widest text-xs">Projectdossier</span>
                {selectedProject?.status === 'completed' && (
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded font-bold uppercase flex items-center"><CheckCircle2 className="h-3 w-3 mr-1" /> Afgerond</span>
                )}
                {selectedProject?.status === 'archived' && (
                  <span className="text-xs bg-slate-500/50 text-slate-200 px-2 py-1 rounded font-bold uppercase flex items-center"><Archive className="h-3 w-3 mr-1" /> Gearchiveerd</span>
                )}
              </div>
              <DialogTitle className="text-3xl font-black flex items-center gap-4">
                {selectedProject?.name}
              <div className="flex gap-2 items-center">
                {selectedProject?.status === 'active' && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30 hover:text-white border-emerald-500/30"
                    onClick={() => handleCloseProject(selectedProject)}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" /> Afronden
                  </Button>
                )}
                {selectedProject?.status === 'completed' && (
                  <>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="bg-blue-500/20 text-blue-100 hover:bg-blue-500/30 hover:text-white border-blue-500/30"
                      onClick={() => handleReopenProject(selectedProject)}
                    >
                      <Folder className="h-4 w-4 mr-2" /> Heropenen
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="bg-slate-500/20 text-slate-100 hover:bg-slate-500/30 hover:text-white border-slate-500/30"
                      onClick={() => handleArchiveProject(selectedProject)}
                    >
                      <Archive className="h-4 w-4 mr-2" /> Archiveren
                    </Button>
                  </>
                )}
                {selectedProject?.status === 'archived' && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="bg-blue-500/20 text-blue-100 hover:bg-blue-500/30 hover:text-white border-blue-500/30"
                    onClick={() => handleReopenProject(selectedProject)}
                  >
                    <Folder className="h-4 w-4 mr-2" /> Heropenen
                  </Button>
                )}
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="bg-primary/20 text-white hover:bg-primary/30 border-none"
                  onClick={() => setIsNotesOpen(true)}
                >
                  <StickyNote className="h-4 w-4 mr-2" /> Projectnotities
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-slate-400 hover:text-white"
                  onClick={() => {
                    setEditingProject(selectedProject);
                    setSelectedProject(null);
                  }}
                  title="Bewerk Project"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
              </div>
              </DialogTitle>
              <p className="text-slate-400 text-sm mt-1">{customers.find(c => c.id === selectedProject?.customerId)?.name}</p>
            </DialogHeader>
          </div>
          
          <div className="p-8 bg-slate-50/50 max-h-[60vh] overflow-y-auto space-y-8">
            {selectedProject && (() => {
              const docs = getProjectDocuments(selectedProject.id);
              
              return (
                <div className="grid gap-6">
                  {docs.quotes.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><FileText className="h-4 w-4 text-blue-500"/> Offertes</h4>
                      {docs.quotes.map(q => (
                        <div key={q.id} className="bg-white p-4 rounded-xl border flex justify-between items-center shadow-sm">
                          <div>
                            <p className="font-bold">{q.number}</p>
                            <p className="text-xs text-muted-foreground">{q.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <DocumentPreviewDialog doc={q} type="Offerte" customer={customers.find(c => c.id === selectedProject?.customerId)!} />
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-primary" onClick={() => setLocation(`/quotes?edit=${q.id}`)} title="Bewerk Offerte">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full font-bold uppercase min-w-[80px] text-center">{q.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {docs.orders.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><ShoppingCart className="h-4 w-4 text-amber-500"/> Bestelbonnen</h4>
                      {docs.orders.map(o => (
                        <div key={o.id} className="bg-white p-4 rounded-xl border flex justify-between items-center shadow-sm">
                          <div>
                            <p className="font-bold">{o.number}</p>
                            <p className="text-xs text-muted-foreground">{o.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <DocumentPreviewDialog doc={o} type="Bestelbon" customer={customers.find(c => c.id === selectedProject?.customerId)!} />
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-primary" onClick={() => setLocation(`/orders?edit=${o.id}`)} title="Bewerk Bestelbon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <span className="text-xs bg-amber-50 text-amber-600 px-2 py-1 rounded-full font-bold uppercase min-w-[80px] text-center">{o.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {docs.workOrders.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><Wrench className="h-4 w-4 text-purple-500"/> Werkorders</h4>
                      {docs.workOrders.map(w => (
                        <div key={w.id} className="bg-white p-4 rounded-xl border flex justify-between items-center shadow-sm">
                          <div>
                            <p className="font-bold">{w.number}</p>
                            <p className="text-xs text-muted-foreground">Gepland: {w.scheduledDate}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <DocumentPreviewDialog doc={w} type="Werkorder" customer={customers.find(c => c.id === selectedProject?.customerId)!} />
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-primary" onClick={() => setLocation(`/work-orders?edit=${w.id}`)} title="Bewerk Werkorder">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <span className="text-xs bg-purple-50 text-purple-600 px-2 py-1 rounded-full font-bold uppercase min-w-[80px] text-center">{w.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {docs.invoices.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><DollarSign className="h-4 w-4 text-green-500"/> Facturen</h4>
                      {docs.invoices.map(i => (
                        <div key={i.id} className="bg-white p-4 rounded-xl border flex justify-between items-center shadow-sm">
                          <div>
                            <p className="font-bold">{i.number}</p>
                            <p className="text-xs text-muted-foreground">{i.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <DocumentPreviewDialog doc={i} type="Factuur" customer={customers.find(c => c.id === selectedProject?.customerId)!} />
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-primary" onClick={() => setLocation(`/invoices?edit=${i.id}`)} title="Bewerk Factuur">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <span className="text-xs bg-green-50 text-green-600 px-2 py-1 rounded-full font-bold uppercase min-w-[80px] text-center">{i.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {docs.purchaseInvoices && docs.purchaseInvoices.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><Receipt className="h-4 w-4 text-purple-500"/> Aankoopfacturen</h4>
                      {docs.purchaseInvoices.map(pi => (
                        <div key={pi.id} className="bg-white p-4 rounded-xl border flex justify-between items-center shadow-sm">
                          <div>
                            <p className="font-bold">{pi.supplierName} <span className="text-muted-foreground font-normal text-sm ml-2">({pi.number})</span></p>
                            <p className="text-xs text-muted-foreground">{pi.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <DocumentPreviewDialog doc={pi} type="Aankoopfactuur" customer={null as any} />
                            <span className="font-bold mr-2">€ {pi.totalAmount.toFixed(2)}</span>
                            <span className="text-xs bg-purple-50 text-purple-600 px-2 py-1 rounded-full font-bold uppercase min-w-[80px] text-center">{pi.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {Object.values(docs).every(arr => !arr || arr.length === 0) && (
                    <div className="text-center py-12 text-slate-400">
                      Nog geen documenten gekoppeld aan dit project.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!editingProject} onOpenChange={(open) => !open && setEditingProject(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Project {editingProject?.name} Bewerken</DialogTitle>
          </DialogHeader>
          {editingProject && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Klant *</Label>
                <Select value={editingProject.customerId} onValueChange={(val) => setEditingProject({...editingProject, customerId: val})}>
                  <SelectTrigger><SelectValue placeholder="Kies een klant" /></SelectTrigger>
                  <SelectContent>
                    {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Projectnaam *</Label>
                <Input value={editingProject.name} onChange={e => setEditingProject({...editingProject, name: e.target.value})} placeholder="bv. Renovatie badkamer" />
              </div>
              <div className="space-y-2">
                <Label>Omschrijving</Label>
                <Textarea value={editingProject.description} onChange={e => setEditingProject({...editingProject, description: e.target.value})} placeholder="Korte omschrijving..." />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingProject(null)}>Annuleren</Button>
            <Button onClick={() => {
              if (editingProject && editingProject.name && editingProject.customerId) {
                updateProject(editingProject.id, editingProject);
                setEditingProject(null);
              }
            }}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Opslaan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={isNotesOpen} onOpenChange={setIsNotesOpen}>
        <DialogContent className="max-w-3xl min-h-[50vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <StickyNote className="h-6 w-6 text-primary" /> 
              Projectnotities - {selectedProject?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 py-4 flex flex-col min-h-[300px]">
            <p className="text-sm text-slate-500 mb-4">Hier kunt u allerlei vrij in te vullen informatie kwijt voor dit project (afspraken, afmetingen, speciale vereisten, etc).</p>
            <Textarea 
              className="flex-1 min-h-[300px] resize-none p-4 text-base bg-amber-50/30 border-amber-200 focus-visible:ring-amber-400"
              placeholder="Typ hier uw notities..."
              value={selectedProject?.notes || ""}
              onChange={(e) => {
                if (selectedProject) {
                  const updatedProject = { ...selectedProject, notes: e.target.value };
                  setSelectedProject(updatedProject);
                  updateProject(selectedProject.id, updatedProject);
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button onClick={() => setIsNotesOpen(false)}>
              <CheckCircle2 className="h-4 w-4 mr-2" /> Sluiten & Bewaren
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}