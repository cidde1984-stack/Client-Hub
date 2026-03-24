import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Customer } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Folder, ChevronRight, ChevronDown, ChevronUp, Pencil, User, MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

import { useLocation } from "wouter";

export default function Customers() {
  const { customers, projects, addCustomer, updateCustomer } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [, setLocation] = useLocation();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => a.name.localeCompare(b.name));

  const Form = () => {
    const { register, handleSubmit, reset } = useForm<Omit<Customer, 'id'>>();
    
    const onSubmit = (data: Omit<Customer, 'id'>) => {
      addCustomer(data);
      toast({ title: "Klant aangemaakt", description: `${data.name} is toegevoegd.` });
      reset();
      setIsOpen(false);
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="name">Naam</Label>
          <Input id="name" {...register("name", { required: true })} placeholder="Bedrijf BV" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register("email")} placeholder="info@bedrijf.be" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Telefoon</Label>
          <Input id="phone" {...register("phone")} placeholder="+32 ..." />
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Adres</Label>
          <Input id="address" {...register("address")} placeholder="Straat 123, Stad" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vatNumber">BTW Nummer</Label>
          <Input id="vatNumber" {...register("vatNumber")} placeholder="BE 0..." />
        </div>
        <Button type="submit" className="w-full">Opslaan</Button>
      </form>
    );
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, editingCustomer);
      toast({ title: "Opgeslagen", description: `Klantgegevens van ${editingCustomer.name} zijn bijgewerkt.` });
      setEditingCustomer(null);
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Klanten</h1>
          <p className="text-muted-foreground">Beheer uw klantenbestand.</p>
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Nieuwe Klant</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Nieuwe Klant Toevoegen</SheetTitle>
            </SheetHeader>
            <Form />
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex items-center gap-4 bg-card p-4 rounded-lg border shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input 
            placeholder="Zoeken op naam of email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {filteredCustomers.length} klant(en)
        </div>
      </div>

      <div className="grid gap-2">
        {filteredCustomers.map((customer) => {
          const isExpanded = expandedId === customer.id;
          const customerProjects = projects.filter(p => p.customerId === customer.id);
          
          return (
            <div 
              key={customer.id} 
              className={`bg-card rounded-lg border transition-all duration-200 ${isExpanded ? 'ring-2 ring-primary/20 shadow-md my-2' : 'hover:border-primary/30 shadow-sm'}`}
            >
              <div 
                className="p-4 flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : customer.id)}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-base">{customer.name}</h3>
                    <div className="flex items-center text-sm text-muted-foreground gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {customer.address || "Geen adres"}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0" 
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingCustomer(customer);
                    }}
                  >
                    <Pencil className="w-4 h-4 text-slate-500" />
                  </Button>
                  
                  <div className="text-slate-400">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t bg-slate-50/50 p-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="font-semibold flex items-center text-slate-700">
                        <User className="w-4 h-4 mr-2 text-primary" />
                        Klantgegevens
                      </h4>
                      <div className="bg-white p-4 rounded-md border shadow-sm space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Naam:</span>
                          <span className="font-medium">{customer.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Email:</span>
                          <span>{customer.email || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Telefoon:</span>
                          <span>{customer.phone || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">BTW Nummer:</span>
                          <span>{customer.vatNumber || '-'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold flex items-center text-slate-700">
                        <Folder className="w-4 h-4 mr-2 text-primary" />
                        Projecten ({customerProjects.length})
                      </h4>
                      <div className="bg-white p-4 rounded-md border shadow-sm">
                        {customerProjects.length > 0 ? (
                          <div className="space-y-2">
                            {customerProjects.map(project => (
                              <div 
                                key={project.id} 
                                className="flex items-center justify-between p-2 hover:bg-slate-50 rounded cursor-pointer border border-transparent hover:border-slate-200"
                                onClick={() => setLocation(`/projects?id=${project.id}`)}
                              >
                                <div>
                                  <p className={`text-sm font-medium ${project.status === 'completed' ? 'text-emerald-700 line-through decoration-emerald-500/30' : project.status === 'archived' ? 'text-slate-500' : ''}`}>
                                    {project.name}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    {project.status === 'active' ? 'Lopend' : project.status === 'completed' ? 'Afgerond' : 'Gearchiveerd'}
                                  </p>
                                </div>
                                <ChevronRight className="h-4 w-4 text-slate-400" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-sm text-muted-foreground py-2 text-center italic">
                            Geen projecten voor deze klant.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {filteredCustomers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-lg border border-dashed mt-4">
            Geen klanten gevonden.
          </div>
        )}
      </div>

      <Dialog open={!!editingCustomer} onOpenChange={(open) => !open && setEditingCustomer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Klant {editingCustomer?.name} Bewerken</DialogTitle>
          </DialogHeader>
          {editingCustomer && (
            <form onSubmit={handleUpdate} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Naam *</Label>
                <Input 
                  id="edit-name" 
                  value={editingCustomer.name} 
                  onChange={e => setEditingCustomer({...editingCustomer, name: e.target.value})} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input 
                  id="edit-email" 
                  type="email" 
                  value={editingCustomer.email} 
                  onChange={e => setEditingCustomer({...editingCustomer, email: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefoon</Label>
                <Input 
                  id="edit-phone" 
                  value={editingCustomer.phone} 
                  onChange={e => setEditingCustomer({...editingCustomer, phone: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-address">Adres</Label>
                <Input 
                  id="edit-address" 
                  value={editingCustomer.address} 
                  onChange={e => setEditingCustomer({...editingCustomer, address: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-vat">BTW Nummer</Label>
                <Input 
                  id="edit-vat" 
                  value={editingCustomer.vatNumber} 
                  onChange={e => setEditingCustomer({...editingCustomer, vatNumber: e.target.value})} 
                />
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setEditingCustomer(null)}>Annuleren</Button>
                <Button type="submit">Opslaan</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
