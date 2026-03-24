import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Technician } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Plus, Search, HardHat } from "lucide-react";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

export default function Technicians() {
  const { technicians, addTechnician } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const filteredTechnicians = technicians.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const Form = () => {
    const { register, handleSubmit, reset } = useForm<Omit<Technician, 'id'>>();
    
    const onSubmit = (data: Omit<Technician, 'id'>) => {
      addTechnician(data);
      toast({ title: "Technieker aangemaakt", description: `${data.name} is toegevoegd.` });
      reset();
      setIsOpen(false);
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="name">Naam</Label>
          <Input id="name" {...register("name", { required: true })} placeholder="Jan Janssens" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register("email")} placeholder="jan@facturatiepro.be" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Telefoon</Label>
          <Input id="phone" {...register("phone")} placeholder="+32 ..." />
        </div>
        <div className="space-y-2">
          <Label htmlFor="specialty">Specialisatie</Label>
          <Input id="specialty" {...register("specialty")} placeholder="bv. Sanitair, Elektriciteit" />
        </div>
        <Button type="submit" className="w-full">Opslaan</Button>
      </form>
    );
  };

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Techniekers</h1>
          <p className="text-muted-foreground">Beheer uw team van techniekers.</p>
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Nieuwe Technieker</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Nieuwe Technieker Toevoegen</SheetTitle>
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
        {filteredTechnicians.map((technician) => (
          <Card key={technician.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                <HardHat className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-base">{technician.name}</CardTitle>
                <div className="text-xs text-muted-foreground">{technician.email}</div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>Specialisatie: {technician.specialty || "Niet opgegeven"}</p>
                <p>{technician.phone}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredTechnicians.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            Geen techniekers gevonden.
          </div>
        )}
      </div>
    </Layout>
  );
}
