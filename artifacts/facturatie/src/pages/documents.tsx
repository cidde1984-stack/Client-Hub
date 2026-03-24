import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, ShoppingCart, Wrench, DollarSign, Search } from "lucide-react";

import { useLocation } from "wouter";

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}

export default function Documents() {
  const { quotes, orders, workOrders, invoices, customers } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [, setLocation] = useLocation();

  // Combine all documents
  const allDocuments = [
    ...quotes.map(q => ({
      id: q.id,
      type: 'Offerte' as const,
      number: q.number,
      customerId: q.customerId,
      date: q.date,
      status: q.status,
      icon: FileText,
    })),
    ...orders.map(o => ({
      id: o.id,
      type: 'Bestelbon' as const,
      number: o.number,
      customerId: o.customerId,
      date: o.date,
      status: o.status,
      icon: ShoppingCart,
    })),
    ...workOrders.map(w => ({
      id: w.id,
      type: 'Werkorder' as const,
      number: w.number,
      customerId: w.customerId,
      date: w.date,
      status: w.status,
      icon: Wrench,
    })),
    ...invoices.map(i => ({
      id: i.id,
      type: 'Factuur' as const,
      number: i.number,
      customerId: i.customerId,
      date: i.date,
      status: i.status,
      icon: DollarSign,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filter documents
  const filtered = allDocuments.filter(doc => {
    if (!searchTerm) return true;
    const customer = customers.find(c => c.id === doc.customerId);
    const searchLower = searchTerm.toLowerCase();
    return (
      doc.number.toLowerCase().includes(searchLower) ||
      doc.type.toLowerCase().includes(searchLower) ||
      customer?.name.toLowerCase().includes(searchLower) ||
      customer?.address.toLowerCase().includes(searchLower)
    );
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-slate-100 text-slate-700';
      case 'sent':
        return 'bg-blue-100 text-blue-700';
      case 'accepted':
      case 'completed':
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'rejected':
        return 'bg-red-100 text-red-700';
      case 'archived':
        return 'bg-slate-100 text-slate-500';
      case 'pending':
      case 'scheduled':
        return 'bg-amber-100 text-amber-700';
      case 'invoiced':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Offerte':
        return 'text-blue-600 bg-blue-50';
      case 'Bestelbon':
        return 'text-amber-600 bg-amber-50';
      case 'Werkorder':
        return 'text-purple-600 bg-purple-50';
      case 'Factuur':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-slate-600 bg-slate-50';
    }
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alle Documenten</h1>
          <p className="text-muted-foreground">Compleet overzicht van offertes, bestelbonnen, werkorders en facturen.</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Zoeken op documentnummer, klant, adres of type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-11"
          />
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
              Geen documenten gevonden
            </div>
          ) : (
            filtered.map(doc => {
              const customer = customers.find(c => c.id === doc.customerId);
              const Icon = doc.icon;

              return (
                <Card key={`${doc.type}-${doc.id}`} className="hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={cn("p-3 rounded-lg", getTypeColor(doc.type))}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-sm">{doc.number}</span>
                          <span className={cn(
                            "text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider",
                            getStatusColor(doc.status)
                          )}>
                            {doc.status}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider bg-slate-100 text-slate-600">
                            {doc.type}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-0.5">
                          <p><span className="font-medium">{customer?.name}</span> • {customer?.address}</p>
                          <p className="text-xs">{doc.date}</p>
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-primary font-bold"
                      onClick={() => {
                        if (doc.type === 'Offerte') setLocation('/quotes');
                        if (doc.type === 'Bestelbon') setLocation('/orders');
                        if (doc.type === 'Werkorder') setLocation('/work-orders');
                        if (doc.type === 'Factuur') setLocation('/invoices');
                      }}
                    >
                      Bekijk / Bewerk
                    </Button>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="text-xs text-muted-foreground text-center pt-4 border-t">
          {filtered.length} van {allDocuments.length} documenten weergegeven
        </div>
      </div>
    </Layout>
  );
}
