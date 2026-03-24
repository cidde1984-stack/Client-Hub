import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore, Product } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Package, Pencil } from "lucide-react";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

export default function Products() {
  const { products, addProduct, updateProduct } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const filteredProducts = products.filter(p => 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const Form = () => {
    const { register, handleSubmit, reset } = useForm<any>();
    
    const onSubmit = (data: any) => {
      addProduct({
        ...data,
        price: Number(data.price),
        vatRate: Number(data.vatRate),
        stock: data.stock ? Number(data.stock) : 0
      });
      toast({ title: "Artikel aangemaakt", description: `${data.description} is toegevoegd.` });
      reset();
      setIsOpen(false);
    };

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="sku">Artikelnummer</Label>
          <Input id="sku" {...register("sku", { required: true })} placeholder="ART-001" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Omschrijving</Label>
          <Input id="description" {...register("description", { required: true })} placeholder="Product omschrijving" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="price">Prijs (€)</Label>
            <Input id="price" type="number" step="0.01" {...register("price", { required: true })} placeholder="0.00" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unit">Eenheid</Label>
            <Input id="unit" {...register("unit", { required: true })} placeholder="st, u, m" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="vatRate">BTW Percentage (%)</Label>
            <Input id="vatRate" type="number" {...register("vatRate", { required: true })} placeholder="21" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stock">Voorraad (Aantal)</Label>
            <Input id="stock" type="number" {...register("stock")} placeholder="0" />
          </div>
        </div>
        <Button type="submit" className="w-full">Opslaan</Button>
      </form>
    );
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editingProduct) {
      updateProduct(editingProduct.id, {
        ...editingProduct,
        price: Number(editingProduct.price),
        vatRate: Number(editingProduct.vatRate),
        stock: editingProduct.stock !== undefined ? Number(editingProduct.stock) : 0
      });
      toast({ title: "Opgeslagen", description: `Artikel ${editingProduct.sku} is bijgewerkt.` });
      setEditingProduct(null);
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Artikels</h1>
          <p className="text-muted-foreground">Beheer uw artikelbestand en voorraad.</p>
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Nieuw Artikel</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Nieuw Artikel Toevoegen</SheetTitle>
            </SheetHeader>
            <Form />
          </SheetContent>
        </Sheet>
      </div>

      <div className="relative mt-6 mb-4">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          className="pl-9 max-w-sm" 
          placeholder="Zoeken op nummer of omschrijving..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="border rounded-lg overflow-hidden bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b font-medium text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Artikelnummer</th>
              <th className="px-4 py-3 text-left">Omschrijving</th>
              <th className="px-4 py-3 text-right">Prijs</th>
              <th className="px-4 py-3 text-center">Eenheid</th>
              <th className="px-4 py-3 text-right">BTW</th>
              <th className="px-4 py-3 text-center">Aantal</th>
              <th className="px-4 py-3 text-center w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 font-medium">{p.sku}</td>
                <td className="px-4 py-3">{p.description}</td>
                <td className="px-4 py-3 text-right">€ {p.price.toFixed(2)}</td>
                <td className="px-4 py-3 text-center">{p.unit}</td>
                <td className="px-4 py-3 text-right">{p.vatRate}%</td>
                <td className="px-4 py-3 text-center font-bold">
                  <span className={p.stock !== undefined && p.stock <= 5 ? "text-destructive" : ""}>
                    {p.stock !== undefined ? p.stock : '-'}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingProduct(p)}>
                    <Pencil className="h-4 w-4 text-slate-500" />
                  </Button>
                </td>
              </tr>
            ))}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  Geen artikels gevonden.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editingProduct} onOpenChange={(open) => !open && setEditingProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Artikel Bewerken</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <form onSubmit={handleUpdate} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-sku">Artikelnummer</Label>
                <Input 
                  id="edit-sku" 
                  value={editingProduct.sku} 
                  onChange={e => setEditingProduct({...editingProduct, sku: e.target.value})} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-desc">Omschrijving</Label>
                <Input 
                  id="edit-desc" 
                  value={editingProduct.description} 
                  onChange={e => setEditingProduct({...editingProduct, description: e.target.value})} 
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-price">Prijs (€)</Label>
                  <Input 
                    id="edit-price" 
                    type="number" 
                    step="0.01" 
                    value={editingProduct.price} 
                    onChange={e => setEditingProduct({...editingProduct, price: Number(e.target.value)})} 
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-unit">Eenheid</Label>
                  <Input 
                    id="edit-unit" 
                    value={editingProduct.unit} 
                    onChange={e => setEditingProduct({...editingProduct, unit: e.target.value})} 
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-vat">BTW Percentage (%)</Label>
                  <Input 
                    id="edit-vat" 
                    type="number" 
                    value={editingProduct.vatRate} 
                    onChange={e => setEditingProduct({...editingProduct, vatRate: Number(e.target.value)})} 
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-stock">Voorraad (Aantal)</Label>
                  <Input 
                    id="edit-stock" 
                    type="number" 
                    value={editingProduct.stock !== undefined ? editingProduct.stock : ''} 
                    onChange={e => setEditingProduct({...editingProduct, stock: e.target.value ? Number(e.target.value) : 0})} 
                  />
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setEditingProduct(null)}>Annuleren</Button>
                <Button type="submit">Opslaan</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
