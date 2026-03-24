import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useStore, WorkOrder, Customer, LineItem } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, User, Wrench, MoreHorizontal, Edit, CheckCircle2, FileText, MapPin } from "lucide-react";
import { format, startOfWeek, addDays, isSameDay, addWeeks, subWeeks, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { PrintableDocument } from "@/components/PrintableDocument";

// Helper function for conditional classes
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}

export default function Planning() {
  const { workOrders, customers, getOrder } = useStore();
  const [, setLocation] = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = [...Array(7)].map((_, i) => addDays(startDate, i));

  const nextWeek = () => setCurrentDate(addWeeks(currentDate, 1));
  const prevWeek = () => setCurrentDate(subWeeks(currentDate, 1));

  const getWorkOrdersForDay = (day: Date) => {
    return workOrders.filter(wo => {
      if (!wo.scheduledDate) return false;
      try {
        const woDate = parseISO(wo.scheduledDate);
        return isSameDay(woDate, day);
      } catch {
        return false;
      }
    });
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Planning</h1>
            <p className="text-muted-foreground">Weekoverzicht van ingeplande werkorders. Klik op een dag voor details.</p>
          </div>
          <div className="flex items-center gap-4 bg-white p-2 rounded-xl shadow-sm border">
            <Button variant="ghost" size="icon" onClick={prevWeek} className="hover:bg-primary/5 text-primary"><ChevronLeft className="h-5 w-5" /></Button>
            <div className="text-sm font-bold min-w-[220px] text-center uppercase tracking-widest text-primary">
              {format(startDate, "dd MMM", { locale: nl })} - {format(addDays(startDate, 6), "dd MMM yyyy", { locale: nl })}
            </div>
            <Button variant="ghost" size="icon" onClick={nextWeek} className="hover:bg-primary/5 text-primary"><ChevronRight className="h-5 w-5" /></Button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-4 min-h-[700px]">
          {weekDays.map((day) => {
            const dayOrders = getWorkOrdersForDay(day);
            const isToday = isSameDay(day, new Date());
            const isWeekend = day.getDay() === 0 || day.getDay() === 6;

            return (
              <div key={day.toString()} className="flex flex-col gap-3 group/day">
                <div 
                  className={cn(
                    "text-center p-3 rounded-2xl border transition-all duration-300 cursor-pointer hover:scale-105",
                    isToday 
                      ? 'bg-primary text-white border-primary shadow-xl z-10' 
                      : isWeekend ? 'bg-slate-100/50 border-slate-200 opacity-80' : 'bg-white border-slate-100 shadow-sm',
                    "hover:border-primary/40"
                  )}
                  onClick={() => setSelectedDay(day)}
                >
                  <p className={cn(
                    "text-[10px] uppercase font-black tracking-[0.2em]",
                    isToday ? 'opacity-90' : 'text-muted-foreground'
                  )}>
                    {format(day, "eee", { locale: nl })}
                  </p>
                  <p className="text-2xl font-black">{format(day, "dd")}</p>
                  {dayOrders.length > 0 && (
                    <div className={cn(
                      "mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full inline-block",
                      isToday ? "bg-white/20" : "bg-primary/10 text-primary"
                    )}>
                      {dayOrders.length} {dayOrders.length === 1 ? 'order' : 'orders'}
                    </div>
                  )}
                </div>

                <div className={cn(
                  "flex-1 rounded-2xl border-2 border-dashed p-2 space-y-3 transition-colors duration-300",
                  isToday ? 'bg-primary/5 border-primary/20' : 'bg-slate-50/50 border-slate-100 group-hover/day:bg-slate-100/50'
                )}>
                  {dayOrders.map(wo => {
                    const customer = customers.find(c => c.id === wo.customerId);
                    return (
                      <Card 
                        key={wo.id} 
                        className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all shadow-md border-primary/5 overflow-hidden group/card bg-white"
                        onClick={() => setSelectedWorkOrder(wo)}
                      >
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-2">
                               <div className={cn(
                                 "w-1.5 h-1.5 rounded-full animate-pulse",
                                 wo.status === 'completed' ? 'bg-green-500' : 
                                 wo.status === 'invoiced' ? 'bg-blue-500' : 'bg-amber-500'
                               )} />
                               <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                                 {wo.number}
                               </span>
                             </div>
                          </div>
                          <p className="text-xs font-bold leading-tight group-hover/card:text-primary transition-colors line-clamp-1">{customer?.name}</p>
                          <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                            <User className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate">{wo.technicianName}</span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {dayOrders.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 py-20 grayscale">
                       <CalendarIcon className="h-10 w-10 text-slate-400 mb-2" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Details View */}
      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden p-0 rounded-3xl border-none shadow-2xl">
          <div className="bg-slate-900 p-8 text-white">
            <DialogHeader>
              <div className="flex items-center gap-3 mb-2">
                <CalendarIcon className="h-5 w-5 text-primary" />
                <span className="text-primary font-bold uppercase tracking-widest text-xs">Dagoverzicht</span>
              </div>
              <DialogTitle className="text-3xl font-black">
                {selectedDay && format(selectedDay, "eeee d MMMM yyyy", { locale: nl })}
              </DialogTitle>
              <p className="text-slate-400 text-sm mt-1">
                {selectedDay && getWorkOrdersForDay(selectedDay).length} geplande werkorders voor deze dag.
              </p>
            </DialogHeader>
          </div>
          
          <div className="p-6 bg-slate-50/50 max-h-[60vh] overflow-y-auto space-y-4">
            {selectedDay && getWorkOrdersForDay(selectedDay).map(wo => {
              const customer = customers.find(c => c.id === wo.customerId);
              return (
                <div 
                  key={wo.id}
                  className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => {
                    setSelectedWorkOrder(wo);
                    setSelectedDay(null);
                  }}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-primary/10 rounded-xl text-primary">
                        <Wrench className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg group-hover:text-primary transition-colors">{customer?.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{wo.number}</span>
                          <span className={cn(
                            "text-[9px] px-2 py-0.5 rounded-full font-bold uppercase",
                            wo.status === 'completed' ? 'bg-green-100 text-green-700' : 
                            wo.status === 'invoiced' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                          )}>
                            {wo.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="rounded-full"><ChevronRight className="h-5 w-5" /></Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <User className="h-4 w-4 text-primary" />
                      <span className="font-medium">{wo.technicianName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Clock className="h-4 w-4 text-primary" />
                      <span>{wo.hoursWorked || 0}u geregistreerd</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {selectedDay && getWorkOrdersForDay(selectedDay).length === 0 && (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CalendarIcon className="h-10 w-10 text-slate-300" />
                </div>
                <h4 className="font-bold text-slate-400">Geen planning voor deze dag</h4>
              </div>
            )}
          </div>
          <DialogFooter className="p-6 bg-white border-t">
            <Button variant="outline" className="w-full rounded-xl h-12 font-bold" onClick={() => setSelectedDay(null)}>
              Sluiten
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Work Order Details View */}
      <Dialog open={!!selectedWorkOrder} onOpenChange={(open) => !open && setSelectedWorkOrder(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0 rounded-3xl border-none shadow-2xl">
          <div className="bg-primary p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Wrench className="h-32 w-32" />
            </div>
            <DialogHeader>
              <div className="flex items-center gap-4 mb-2">
                <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                  {selectedWorkOrder?.status}
                </span>
                <span className="text-white/60 text-xs font-bold uppercase tracking-widest">
                  {selectedWorkOrder?.number}
                </span>
              </div>
              <DialogTitle className="text-4xl font-black tracking-tight">
                {customers.find(c => c.id === selectedWorkOrder?.customerId)?.name}
              </DialogTitle>
              <p className="text-primary-foreground/80 mt-2 font-medium">
                Ingepland voor: {selectedWorkOrder?.scheduledDate} door {selectedWorkOrder?.technicianName}
              </p>
            </DialogHeader>
          </div>
          
          <div className="p-8 grid grid-cols-2 gap-8 bg-white">
            <div className="space-y-6">
              <div className="space-y-2">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Technicus details</h4>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{selectedWorkOrder?.technicianName}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Hoofdtechnicus</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Koppelingsdetails</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Bestelbon</p>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-sm">{selectedWorkOrder?.orderNumber}</p>
                      {selectedWorkOrder && getOrder(selectedWorkOrder.orderId) && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] font-bold text-primary hover:text-primary hover:bg-primary/5">
                              <FileText className="h-3 w-3 mr-1" /> BEKIJK
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                            <DialogHeader>
                              <DialogTitle>Bestelbon - {selectedWorkOrder.orderNumber}</DialogTitle>
                            </DialogHeader>
                            <div className="border shadow-sm p-4 bg-white mt-4">
                               <PrintableDocument 
                                 type="Bestelbon"
                                 number={selectedWorkOrder.orderNumber}
                                 date={getOrder(selectedWorkOrder.orderId)!.date}
                                 customer={customers.find(c => c.id === selectedWorkOrder.customerId)!}
                                 items={getOrder(selectedWorkOrder.orderId)!.items}
                               />
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold mb-1">Status</p>
                    <p className="font-bold text-sm capitalize">{selectedWorkOrder?.status}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col justify-end gap-3">
              <Button 
                size="lg" 
                className="w-full h-14 rounded-2xl shadow-xl shadow-primary/20 font-bold text-lg"
                onClick={() => {
                  setSelectedWorkOrder(null);
                  setLocation("/work-orders");
                }}
              >
                <Edit className="h-5 w-5" />
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="w-full h-14 rounded-2xl font-bold border-2"
                onClick={() => setSelectedWorkOrder(null)}
              >
                Sluiten
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
