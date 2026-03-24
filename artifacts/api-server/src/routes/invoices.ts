import { Router, type IRouter, type Request, type Response } from "express";
import { db, invoicesTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateProjectInvoiceBody,
  UpdateInvoiceBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

function isAdmin(req: Request): boolean {
  if (!req.isAuthenticated()) return false;
  if (ADMIN_USER_ID) return req.user.id === ADMIN_USER_ID;
  return false;
}

function calcTotals(lineItems: Array<{ description: string; quantity: number; unitPrice: number; total?: number }>, taxPercent: number) {
  const subtotal = lineItems.reduce((sum, item) => {
    const total = item.quantity * item.unitPrice;
    item.total = Math.round(total * 100) / 100;
    return sum + total;
  }, 0);
  const tax = subtotal * (taxPercent / 100);
  const total = subtotal + tax;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

function serializeInvoice(inv: typeof invoicesTable.$inferSelect) {
  return {
    ...inv,
    lineItems: inv.lineItems as unknown[],
    subtotal: Number(inv.subtotal),
    taxPercent: Number(inv.taxPercent),
    total: Number(inv.total),
  };
}

// List invoices for a project
router.get("/projects/:id/invoices", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid project ID" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  if (project.userId !== req.user.id && !isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const invoices = await db.select().from(invoicesTable).where(eq(invoicesTable.projectId, id));
  res.json(invoices.map(serializeInvoice));
});

// Admin — create invoice
router.post("/projects/:id/invoices", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid project ID" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const parsed = CreateProjectInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, lineItems, taxPercent = 0, dueDate, notes, quoteId, status = "draft" } = parsed.data;
  const items = lineItems as Array<{ description: string; quantity: number; unitPrice: number; total?: number }>;
  const { subtotal, total } = calcTotals(items, taxPercent);

  const [invoice] = await db.insert(invoicesTable).values({
    projectId: id,
    quoteId: quoteId ?? null,
    title,
    lineItems: items as unknown as Record<string, unknown>[],
    subtotal: String(subtotal),
    taxPercent: String(taxPercent),
    total: String(total),
    status,
    dueDate: dueDate ?? null,
    notes: notes ?? null,
  }).returning();

  res.status(201).json(serializeInvoice(invoice));
});

// Admin — update invoice
router.patch("/invoices/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [existing] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Invoice not found" }); return; }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title != null) updates.title = parsed.data.title;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.dueDate !== undefined) updates.dueDate = parsed.data.dueDate;
  if (parsed.data.paidAt !== undefined) updates.paidAt = parsed.data.paidAt;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;
  if (parsed.data.quoteId !== undefined) updates.quoteId = parsed.data.quoteId;

  if (parsed.data.lineItems !== undefined) {
    const items = parsed.data.lineItems as Array<{ description: string; quantity: number; unitPrice: number; total?: number }>;
    const taxPct = parsed.data.taxPercent != null ? Number(parsed.data.taxPercent) : Number(existing.taxPercent);
    const { subtotal, total } = calcTotals(items, taxPct);
    updates.lineItems = items;
    updates.subtotal = String(subtotal);
    updates.total = String(total);
    updates.taxPercent = String(taxPct);
  } else if (parsed.data.taxPercent != null) {
    const items = existing.lineItems as Array<{ description: string; quantity: number; unitPrice: number; total?: number }>;
    const { subtotal, total } = calcTotals(items, Number(parsed.data.taxPercent));
    updates.subtotal = String(subtotal);
    updates.total = String(total);
    updates.taxPercent = String(parsed.data.taxPercent);
  }

  const [updated] = await db.update(invoicesTable).set(updates).where(eq(invoicesTable.id, id)).returning();
  res.json(serializeInvoice(updated));
});

export default router;
