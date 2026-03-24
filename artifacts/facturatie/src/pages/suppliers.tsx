import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Supplier } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Plus, Search, Truck } from "lucide-react";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

export default function Suppliers() {
  const { suppliers, addSupplier } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const Form = () => {
    const { register, handleSubmit, reset } = useForm<Omit<Supplier, 'id'>>();
    
    const onSubmit = (data: Omit<Supplier, 'id'>) => {
      addSupplier(data);
      toast({ title: "Leverancier aangemaakt", description: `${data.name} is toegevoegd.` });
      reset();
      setIsOpen(false);
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="name">Bedrijfsnaam</Label>
          <Input id="name" {...register("name", { required: true })} placeholder="Leverancier NV" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactPerson">Contactpersoon</Label>
          <Input id="contactPerson" {...register("contactPerson")} placeholder="Naam contactpersoon" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Adres</Label>
          <Input id="address" {...register("address")} placeholder="Straat 123, Stad" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Telefoon</Label>
            <Input id="phone" {...register("phone")} placeholder="+32 ..." />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} placeholder="info@leverancier.be" />
          </div>
        </div>
        <Button type="submit" className="w-full">Opslaan</Button>
      </form>
    );
  };

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leveranciers</h1>
          <p className="text-muted-foreground">Beheer uw leveranciersbestand.</p>
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Nieuwe Leverancier</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Nieuwe Leverancier Toevoegen</SheetTitle>
            </SheetHeader>
            <Form />
          </SheetContent>
        </Sheet>
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          className="pl-9 max-w-sm" 
          placeholder="Zoeken..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map((supplier) => (
          <Card key={supplier.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                <Truck className="w-5 h-5" />
              </div>
              <div className="space-y-1 flex-1">
                <CardTitle className="text-base">{supplier.name}</CardTitle>
                <div className="text-xs text-muted-foreground">{supplier.contactPerson}</div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>{supplier.address || "Geen adres"}</p>
                <p>{supplier.phone}</p>
                <p>{supplier.email}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredSuppliers.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            Geen leveranciers gevonden.
          </div>
        )}
      </div>
    </Layout>
  );
}
