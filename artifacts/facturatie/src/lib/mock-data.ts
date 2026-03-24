import { useState, useEffect } from 'react';

// Types
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  address: string;
  phone: string;
  email: string;
}

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
}

export interface Product {
  id: string;
  sku: string;
  description: string;
  price: number;
  unit: string;
  vatRate: number;
  stock?: number;
}

export interface LineItem {
  id: string;
  productId?: string;
  description: string;
  quantity: number;
  price: number;
  vatRate?: number;
}

export interface TodoItem {
  id: string;
  description: string;
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  customerId: string;
  description: string;
  status: 'active' | 'completed' | 'archived';
  date: string;
  notes?: string;
}

export interface Quote {
  id: string;
  number: string;
  customerId: string;
  projectId?: string;
  date: string;
  validUntil: string;
  items: LineItem[];
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'ordered' | 'archived';
}

export interface Order {
  id: string;
  number: string;
  quoteId?: string;
  projectId?: string;
  customerId: string;
  date: string;
  items: LineItem[];
  status: 'pending' | 'scheduled' | 'completed' | 'invoiced' | 'archived';
}

export interface WorkOrder {
  id: string;
  number: string;
  orderId: string;
  orderNumber: string;
  projectId?: string;
  customerId: string;
  scheduledDate?: string;
  technicianId?: string;
  technicianName?: string;
  performedWork: string;
  commentsForCustomer: string;
  photos: string[];
  status: 'pending' | 'scheduled' | 'completed' | 'sent' | 'invoiced' | 'archived';
  date: string;
  hoursWorked?: number;
  startTime?: string;
  endTime?: string;
  todos?: TodoItem[];
  customerSignature?: string;
  technicianSignature?: string;
}

export interface Invoice {
  id: string;
  number: string;
  quoteId?: string;
  orderId?: string;
  workOrderId?: string;
  projectId?: string;
  customerId: string;
  date: string;
  dueDate: string;
  items: LineItem[];
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'archived';
}

export interface PurchaseInvoice {
  id: string;
  number: string;
  supplierName: string;
  supplierVat: string;
  date: string;
  dueDate: string;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  status: 'new' | 'booked' | 'paid' | 'archived';
  projectId?: string;
  orderId?: string;
  documentUrl?: string;
}

export interface StoreState {
  customers: Customer[];
  suppliers: Supplier[];
  technicians: Technician[];
  products: Product[];
  projects: Project[];
  quotes: Quote[];
  orders: Order[];
  workOrders: WorkOrder[];
  invoices: Invoice[];
  purchaseInvoices: PurchaseInvoice[];
}

// ─── Singleton state ───────────────────────────────────────────────────────────

const EMPTY: StoreState = {
  customers: [],
  suppliers: [],
  technicians: [],
  products: [],
  projects: [],
  quotes: [],
  orders: [],
  workOrders: [],
  invoices: [],
  purchaseInvoices: [],
};

let _state: StoreState = { ...EMPTY };
let _loaded = false;
let _lastUpdatedAt: string | null = null;
let _saveTimer: ReturnType<typeof setTimeout> | null = null;
const _listeners = new Set<() => void>();

function notify() {
  _listeners.forEach(fn => fn());
}

const API = '/api';

async function fetchFromApi(): Promise<void> {
  try {
    const res = await fetch(`${API}/fp/data`, { credentials: 'include' });
    if (!res.ok) return;
    const json = await res.json();
    _state = { ...EMPTY, ...(json.data as Partial<StoreState>) };
    _lastUpdatedAt = json.updatedAt;
    _loaded = true;
    notify();
  } catch { /* ignore */ }
}

async function saveToApi(): Promise<void> {
  try {
    const res = await fetch(`${API}/fp/data`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: _state }),
    });
    if (res.ok) {
      const json = await res.json();
      _lastUpdatedAt = json.updatedAt;
    }
  } catch { /* ignore */ }
}

function scheduleSave() {
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(saveToApi, 300);
}

function mutate(updater: (s: StoreState) => StoreState) {
  _state = updater(_state);
  notify();
  scheduleSave();
}

// Poll for remote changes every 6 seconds
async function pollForChanges() {
  try {
    const res = await fetch(`${API}/fp/data/updated-at`, { credentials: 'include' });
    if (!res.ok) return;
    const { updatedAt } = await res.json();
    if (updatedAt && updatedAt !== _lastUpdatedAt) {
      await fetchFromApi();
    }
  } catch { /* ignore */ }
}

let _pollInterval: ReturnType<typeof setInterval> | null = null;

function startPolling() {
  if (_pollInterval) return;
  _pollInterval = setInterval(pollForChanges, 6000);
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const generateId = () => Math.random().toString(36).substr(2, 9);
const generateNumber = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`;

// ─── Public store API ──────────────────────────────────────────────────────────

export const store = {
  // State accessors
  getCustomers: () => _state.customers,
  getCustomer: (id: string) => _state.customers.find(c => c.id === id),
  getSuppliers: () => _state.suppliers,
  getTechnicians: () => _state.technicians,
  getProducts: () => _state.products,
  getProjects: () => _state.projects,
  getProject: (id: string) => _state.projects.find(p => p.id === id),
  getQuotes: () => _state.quotes,
  getQuoteByNumber: (number: string) => _state.quotes.find(q => q.number === number),
  getOrders: () => _state.orders,
  getOrder: (id: string) => _state.orders.find(o => o.id === id),
  getOrderByNumber: (number: string) => _state.orders.find(o => o.number === number),
  getWorkOrders: () => _state.workOrders,
  getWorkOrder: (id: string) => _state.workOrders.find(w => w.id === id),
  getInvoices: () => _state.invoices,
  getInvoice: (id: string) => _state.invoices.find(i => i.id === id),
  getPurchaseInvoices: () => _state.purchaseInvoices,

  // Customers
  addCustomer: (customer: Omit<Customer, 'id'>) => {
    const newC = { ...customer, id: generateId() };
    mutate(s => ({ ...s, customers: [...s.customers, newC] }));
    return newC;
  },
  updateCustomer: (id: string, updates: Partial<Customer>) => {
    mutate(s => ({ ...s, customers: s.customers.map(c => c.id === id ? { ...c, ...updates } : c) }));
  },

  // Suppliers
  addSupplier: (supplier: Omit<Supplier, 'id'>) => {
    const newS = { ...supplier, id: generateId() };
    mutate(s => ({ ...s, suppliers: [...s.suppliers, newS] }));
    return newS;
  },
  updateSupplier: (id: string, updates: Partial<Supplier>) => {
    mutate(s => ({ ...s, suppliers: s.suppliers.map(su => su.id === id ? { ...su, ...updates } : su) }));
  },

  // Technicians
  addTechnician: (technician: Omit<Technician, 'id'>) => {
    const newT = { ...technician, id: generateId() };
    mutate(s => ({ ...s, technicians: [...s.technicians, newT] }));
    return newT;
  },
  updateTechnician: (id: string, updates: Partial<Technician>) => {
    mutate(s => ({ ...s, technicians: s.technicians.map(t => t.id === id ? { ...t, ...updates } : t) }));
  },

  // Products
  addProduct: (product: Omit<Product, 'id'>) => {
    const newP = { ...product, id: generateId() };
    mutate(s => ({ ...s, products: [...s.products, newP] }));
    return newP;
  },
  updateProduct: (id: string, updates: Partial<Product>) => {
    mutate(s => ({ ...s, products: s.products.map(p => p.id === id ? { ...p, ...updates } : p) }));
  },

  // Projects
  addProject: (project: Omit<Project, 'id'>) => {
    const newP = { ...project, id: generateId() };
    mutate(s => ({ ...s, projects: [...s.projects, newP] }));
    return newP;
  },
  updateProject: (id: string, updates: Partial<Project>) => {
    mutate(s => ({ ...s, projects: s.projects.map(p => p.id === id ? { ...p, ...updates } : p) }));
  },

  // Quotes
  addQuote: (quote: Omit<Quote, 'id' | 'number'>) => {
    const newQ = { ...quote, id: generateId(), number: generateNumber('OFF') };
    mutate(s => ({ ...s, quotes: [...s.quotes, newQ] }));
    return newQ;
  },
  updateQuote: (id: string, updates: Partial<Quote>) => {
    mutate(s => ({ ...s, quotes: s.quotes.map(q => q.id === id ? { ...q, ...updates } : q) }));
  },
  updateQuoteStatus: (id: string, status: Quote['status']) => {
    mutate(s => ({ ...s, quotes: s.quotes.map(q => q.id === id ? { ...q, status } : q) }));
  },

  // Orders
  addOrder: (order: Omit<Order, 'id' | 'number'>) => {
    const newO = { ...order, id: generateId(), number: generateNumber('BEST') };
    mutate(s => {
      const updatedProducts = s.products.map(p => {
        const qty = order.items
          .filter(i => i.productId === p.id || (i.productId === undefined && i.description === p.description))
          .reduce((sum, i) => sum + i.quantity, 0);
        return qty > 0 && p.stock !== undefined ? { ...p, stock: p.stock - qty } : p;
      });
      return { ...s, orders: [...s.orders, newO], products: updatedProducts };
    });
    return newO;
  },
  updateOrder: (id: string, updates: Partial<Order>) => {
    mutate(s => ({ ...s, orders: s.orders.map(o => o.id === id ? { ...o, ...updates } : o) }));
  },
  updateOrderStatus: (id: string, status: Order['status']) => {
    mutate(s => ({ ...s, orders: s.orders.map(o => o.id === id ? { ...o, status } : o) }));
  },

  // Work Orders
  addWorkOrder: (workOrder: Omit<WorkOrder, 'id' | 'number'>) => {
    const newW = { ...workOrder, id: generateId(), number: generateNumber('WO') };
    mutate(s => ({ ...s, workOrders: [...s.workOrders, newW] }));
    return newW;
  },
  updateWorkOrder: (id: string, updates: Partial<WorkOrder>) => {
    mutate(s => ({ ...s, workOrders: s.workOrders.map(w => w.id === id ? { ...w, ...updates } : w) }));
  },

  // Invoices
  addInvoice: (invoice: Omit<Invoice, 'id' | 'number'>) => {
    const newI = { ...invoice, id: generateId(), number: generateNumber('FACT') };
    mutate(s => ({ ...s, invoices: [...s.invoices, newI] }));
    return newI;
  },
  updateInvoice: (id: string, updates: Partial<Invoice>) => {
    mutate(s => ({ ...s, invoices: s.invoices.map(i => i.id === id ? { ...i, ...updates } : i) }));
  },

  // Purchase Invoices
  addPurchaseInvoice: (pi: Omit<PurchaseInvoice, 'id'>) => {
    const newPI = { ...pi, id: generateId() };
    mutate(s => ({ ...s, purchaseInvoices: [...s.purchaseInvoices, newPI] }));
    return newPI;
  },
  updatePurchaseInvoice: (id: string, updates: Partial<PurchaseInvoice>) => {
    mutate(s => ({ ...s, purchaseInvoices: s.purchaseInvoices.map(pi => pi.id === id ? { ...pi, ...updates } : pi) }));
  },

  // Subscribe to changes (returns unsubscribe fn)
  subscribe: (fn: () => void) => {
    _listeners.add(fn);
    return () => { _listeners.delete(fn); };
  },

  isLoaded: () => _loaded,
};

// Initialize: load data from API
fetchFromApi().then(() => startPolling());

// Public reload (call after login)
export async function reloadStore(): Promise<void> {
  await fetchFromApi();
  startPolling();
}

// ─── React hook ────────────────────────────────────────────────────────────────

export function useStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = store.subscribe(() => setTick(t => t + 1));
    return unsub;
  }, []);

  return {
    // Data (read directly from singleton so always fresh)
    customers: store.getCustomers(),
    suppliers: store.getSuppliers(),
    technicians: store.getTechnicians(),
    products: store.getProducts(),
    projects: store.getProjects(),
    quotes: store.getQuotes(),
    orders: store.getOrders(),
    workOrders: store.getWorkOrders(),
    invoices: store.getInvoices(),
    purchaseInvoices: store.getPurchaseInvoices(),
    loaded: store.isLoaded(),

    // Mutation methods
    addCustomer: store.addCustomer,
    updateCustomer: store.updateCustomer,
    getCustomer: store.getCustomer,
    addSupplier: store.addSupplier,
    updateSupplier: store.updateSupplier,
    addTechnician: store.addTechnician,
    updateTechnician: store.updateTechnician,
    addProduct: store.addProduct,
    updateProduct: store.updateProduct,
    addProject: store.addProject,
    updateProject: store.updateProject,
    getProject: store.getProject,
    addQuote: store.addQuote,
    updateQuote: store.updateQuote,
    updateQuoteStatus: store.updateQuoteStatus,
    getQuoteByNumber: store.getQuoteByNumber,
    addOrder: store.addOrder,
    updateOrder: store.updateOrder,
    updateOrderStatus: store.updateOrderStatus,
    getOrder: store.getOrder,
    getOrderByNumber: store.getOrderByNumber,
    addWorkOrder: store.addWorkOrder,
    updateWorkOrder: store.updateWorkOrder,
    getWorkOrder: store.getWorkOrder,
    addInvoice: store.addInvoice,
    updateInvoice: store.updateInvoice,
    getInvoice: store.getInvoice,
    addPurchaseInvoice: store.addPurchaseInvoice,
    updatePurchaseInvoice: store.updatePurchaseInvoice,
  };
}
