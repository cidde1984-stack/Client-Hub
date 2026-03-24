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
  number: string; // Factuurnummer van leverancier
  supplierName: string;
  supplierVat: string;
  date: string;
  dueDate: string;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  status: 'new' | 'booked' | 'paid' | 'archived';
  projectId?: string;
  orderId?: string; // Interne bestelbon
  documentUrl?: string; // Link naar peppol XML/PDF mockup
}

// Mock Data Store (LocalStorage wrapper)
const STORAGE_KEYS = {
  CUSTOMERS: 'fp_customers',
  SUPPLIERS: 'fp_suppliers',
  TECHNICIANS: 'fp_technicians',
  PRODUCTS: 'fp_products',
  PROJECTS: 'fp_projects',
  QUOTES: 'fp_quotes',
  ORDERS: 'fp_orders',
  WORK_ORDERS: 'fp_work_orders',
  INVOICES: 'fp_invoices',
  PURCHASE_INVOICES: 'fp_purchase_invoices',
};

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);
const generateNumber = (prefix: string) => `${prefix}-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(4, '0')}`;

// Store Implementation
export const store = {
  // Customers
  getCustomers: (): Customer[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
    } catch { return []; }
  },
  addCustomer: (customer: Omit<Customer, 'id'>) => {
    const customers = store.getCustomers();
    const newCustomer = { ...customer, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify([...customers, newCustomer]));
    return newCustomer;
  },
  updateCustomer: (id: string, updates: Partial<Customer>) => {
    const customers = store.getCustomers();
    const updated = customers.map(c => c.id === id ? { ...c, ...updates } : c);
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(updated));
  },
  getCustomer: (id: string) => store.getCustomers().find(c => c.id === id),

  // Suppliers
  getSuppliers: (): Supplier[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
    } catch { return []; }
  },
  addSupplier: (supplier: Omit<Supplier, 'id'>) => {
    const suppliers = store.getSuppliers();
    const newSupplier = { ...supplier, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify([...suppliers, newSupplier]));
    return newSupplier;
  },

  // Technicians
  getTechnicians: (): Technician[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TECHNICIANS) || '[]');
    } catch { return []; }
  },
  addTechnician: (technician: Omit<Technician, 'id'>) => {
    const technicians = store.getTechnicians();
    const newTechnician = { ...technician, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.TECHNICIANS, JSON.stringify([...technicians, newTechnician]));
    return newTechnician;
  },

  // Products
  getProducts: (): Product[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
    } catch { return []; }
  },
  addProduct: (product: Omit<Product, 'id'>) => {
    const products = store.getProducts();
    const newProduct = { ...product, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([...products, newProduct]));
    return newProduct;
  },
  updateProduct: (id: string, updates: Partial<Product>) => {
    const products = store.getProducts();
    const updated = products.map(p => p.id === id ? { ...p, ...updates } : p);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updated));
  },

  // Projects
  getProjects: (): Project[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECTS) || '[]');
    } catch { return []; }
  },
  addProject: (project: Omit<Project, 'id'>) => {
    const projects = store.getProjects();
    const newProject = { ...project, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify([...projects, newProject]));
    return newProject;
  },
  updateProject: (id: string, updates: Partial<Project>) => {
    const projects = store.getProjects();
    const updated = projects.map(p => p.id === id ? { ...p, ...updates } : p);
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(updated));
  },
  getProject: (id: string) => store.getProjects().find(p => p.id === id),

  // Quotes
  getQuotes: (): Quote[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.QUOTES) || '[]');
    } catch { return []; }
  },
  addQuote: (quote: Omit<Quote, 'id' | 'number'>) => {
    const quotes = store.getQuotes();
    const newQuote = { 
      ...quote, 
      id: generateId(), 
      number: generateNumber('OFF') 
    };
    localStorage.setItem(STORAGE_KEYS.QUOTES, JSON.stringify([...quotes, newQuote]));
    return newQuote;
  },
  updateQuote: (id: string, updates: Partial<Quote>) => {
    const quotes = store.getQuotes();
    const updated = quotes.map(q => q.id === id ? { ...q, ...updates } : q);
    localStorage.setItem(STORAGE_KEYS.QUOTES, JSON.stringify(updated));
  },
  updateQuoteStatus: (id: string, status: Quote['status']) => {
    store.updateQuote(id, { status });
  },
  getQuoteByNumber: (number: string) => store.getQuotes().find(q => q.number === number),

  // Orders
  getOrders: (): Order[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
    } catch { return []; }
  },
  addOrder: (order: Omit<Order, 'id' | 'number'>) => {
    const orders = store.getOrders();
    const newOrder = { 
      ...order, 
      id: generateId(), 
      number: generateNumber('BEST') 
    };

    // Verminder voorraad van bestelde artikels
    const products = store.getProducts();
    let productsUpdated = false;
    const updatedProducts = products.map(p => {
      const orderedQuantity = order.items
        .filter(item => item.productId === p.id || (item.productId === undefined && item.description === p.description))
        .reduce((sum, item) => sum + item.quantity, 0);
        
      if (orderedQuantity > 0 && p.stock !== undefined) {
        productsUpdated = true;
        return { ...p, stock: p.stock - orderedQuantity };
      }
      return p;
    });
    
    if (productsUpdated) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updatedProducts));
    }

    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([...orders, newOrder]));
    return newOrder;
  },
  updateOrder: (id: string, updates: Partial<Order>) => {
    const orders = store.getOrders();
    const updated = orders.map(o => o.id === id ? { ...o, ...updates } : o);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
  },
  updateOrderStatus: (id: string, status: Order['status']) => {
    store.updateOrder(id, { status });
  },
  getOrder: (id: string) => store.getOrders().find(o => o.id === id),
  getOrderByNumber: (number: string) => store.getOrders().find(o => o.number === number),

  // Work Orders
  getWorkOrders: (): WorkOrder[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_ORDERS) || '[]');
    } catch { return []; }
  },
  addWorkOrder: (workOrder: Omit<WorkOrder, 'id' | 'number'>) => {
    const workOrders = store.getWorkOrders();
    const newWorkOrder = { 
      ...workOrder, 
      id: generateId(), 
      number: generateNumber('WKO') 
    };
    localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify([...workOrders, newWorkOrder]));
    return newWorkOrder;
  },
  updateWorkOrder: (id: string, updates: Partial<WorkOrder>) => {
    const workOrders = store.getWorkOrders();
    const updated = workOrders.map(wo => wo.id === id ? { ...wo, ...updates } : wo);
    localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify(updated));
  },

  // Invoices
  getInvoices: (): Invoice[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.INVOICES) || '[]');
    } catch { return []; }
  },
  addInvoice: (invoice: Omit<Invoice, 'id' | 'number'>) => {
    const invoices = store.getInvoices();
    
    // Generate sequential invoice number (FAC-YYYY-XXX)
    const year = new Date().getFullYear();
    const currentYearInvoices = invoices.filter(i => i.number.startsWith(`FAC-${year}-`));
    
    let sequenceNumber = 100; // Start at 100
    if (currentYearInvoices.length > 0) {
      // Find the highest sequence number for the current year
      const highestSeq = Math.max(...currentYearInvoices.map(i => {
        const parts = i.number.split('-');
        return parseInt(parts[2], 10) || 0;
      }));
      sequenceNumber = highestSeq >= 100 ? highestSeq + 1 : 100;
    }
    
    const formattedNumber = `FAC-${year}-${sequenceNumber.toString().padStart(3, '0')}`;
    
    const newInvoice = { 
      ...invoice, 
      id: generateId(), 
      number: formattedNumber 
    };
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify([...invoices, newInvoice]));
    return newInvoice;
  },
  updateInvoice: (id: string, updates: Partial<Invoice>) => {
    const invoices = store.getInvoices();
    const updated = invoices.map(inv => inv.id === id ? { ...inv, ...updates } : inv);
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(updated));
  },

  // Purchase Invoices
  getPurchaseInvoices: (): PurchaseInvoice[] => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_INVOICES) || '[]');
    } catch { return []; }
  },
  addPurchaseInvoice: (invoice: Omit<PurchaseInvoice, 'id'>) => {
    const invoices = store.getPurchaseInvoices();
    const newInvoice = { ...invoice, id: generateId() };
    localStorage.setItem(STORAGE_KEYS.PURCHASE_INVOICES, JSON.stringify([...invoices, newInvoice]));
    return newInvoice;
  },
  updatePurchaseInvoice: (id: string, updates: Partial<PurchaseInvoice>) => {
    const invoices = store.getPurchaseInvoices();
    const updated = invoices.map(inv => inv.id === id ? { ...inv, ...updates } : inv);
    localStorage.setItem(STORAGE_KEYS.PURCHASE_INVOICES, JSON.stringify(updated));
  },
};

// React Hook for easy data access
export function useStore() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>([]);

  const refresh = () => {
    setCustomers(store.getCustomers());
    setSuppliers(store.getSuppliers());
    setTechnicians(store.getTechnicians());
    setProducts(store.getProducts());
    setProjects(store.getProjects());
    setQuotes(store.getQuotes());
    setOrders(store.getOrders());
    setWorkOrders(store.getWorkOrders());
    setInvoices(store.getInvoices());
    setPurchaseInvoices(store.getPurchaseInvoices());
  };

  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  return {
    customers,
    suppliers,
    technicians,
    products,
    projects,
    quotes,
    orders,
    workOrders,
    invoices,
    purchaseInvoices,
    refresh,
    addCustomer: (c: Omit<Customer, 'id'>) => { const r = store.addCustomer(c); refresh(); return r; },
    updateCustomer: (id: string, updates: Partial<Customer>) => { store.updateCustomer(id, updates); refresh(); },
    addSupplier: (s: Omit<Supplier, 'id'>) => { const r = store.addSupplier(s); refresh(); return r; },
    addTechnician: (t: Omit<Technician, 'id'>) => { const r = store.addTechnician(t); refresh(); return r; },
    addProduct: (p: Omit<Product, 'id'>) => { const r = store.addProduct(p); refresh(); return r; },
    updateProduct: (id: string, updates: Partial<Product>) => { store.updateProduct(id, updates); refresh(); },
    addProject: (p: Omit<Project, 'id'>) => { const r = store.addProject(p); refresh(); return r; },
    addQuote: (q: Omit<Quote, 'id' | 'number'>) => { const r = store.addQuote(q); refresh(); return r; },
    addOrder: (o: Omit<Order, 'id' | 'number'>) => { const r = store.addOrder(o); refresh(); return r; },
    addWorkOrder: (wo: Omit<WorkOrder, 'id' | 'number'>) => { const r = store.addWorkOrder(wo); refresh(); return r; },
    addInvoice: (i: Omit<Invoice, 'id' | 'number'>) => { const r = store.addInvoice(i); refresh(); return r; },
    addPurchaseInvoice: (i: Omit<PurchaseInvoice, 'id'>) => { const r = store.addPurchaseInvoice(i); refresh(); return r; },
    updateProject: (id: string, updates: Partial<Project>) => { store.updateProject(id, updates); refresh(); },
    updateQuote: (id: string, updates: Partial<Quote>) => { store.updateQuote(id, updates); refresh(); },
    updateQuoteStatus: (id: string, status: Quote['status']) => { store.updateQuoteStatus(id, status); refresh(); },
    updateOrder: (id: string, updates: Partial<Order>) => { store.updateOrder(id, updates); refresh(); },
    updateOrderStatus: (id: string, status: Order['status']) => { store.updateOrderStatus(id, status); refresh(); },
    updateWorkOrder: (id: string, updates: Partial<WorkOrder>) => { store.updateWorkOrder(id, updates); refresh(); },
    updateInvoice: (id: string, updates: Partial<Invoice>) => { store.updateInvoice(id, updates); refresh(); },
    updatePurchaseInvoice: (id: string, updates: Partial<PurchaseInvoice>) => { store.updatePurchaseInvoice(id, updates); refresh(); },
    getProject: store.getProject,
    getQuoteByNumber: store.getQuoteByNumber,
    getCustomer: store.getCustomer,
    getOrder: store.getOrder,
    getOrderByNumber: store.getOrderByNumber,
    getTechnician: (id: string) => store.getTechnicians().find(t => t.id === id)
  };
}
