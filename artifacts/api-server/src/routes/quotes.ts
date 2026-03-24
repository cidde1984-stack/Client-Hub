import { Router, type IRouter, type Request, type Response } from "express";
import { db, quotesTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateProjectQuoteBody,
  UpdateQuoteBody,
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

async function getProjectAndCheckAccess(req: Request, res: Response, projectId: number): Promise<typeof projectsTable.$inferSelect | null> {
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return null;
  }
  if (project.userId !== req.user!.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }
  return project;
}

// List quotes for a project
router.get("/projects/:id/quotes", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid project ID" }); return; }
  const project = await getProjectAndCheckAccess(req, res, id);
  if (!project) return;

  const quotes = await db.select().from(quotesTable).where(eq(quotesTable.projectId, id));
  res.json(quotes.map(q => ({
    ...q,
    lineItems: q.lineItems as unknown[],
    subtotal: Number(q.subtotal),
    taxPercent: Number(q.taxPercent),
    total: Number(q.total),
  })));
});

// Admin — create quote
router.post("/projects/:id/quotes", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid project ID" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const parsed = CreateProjectQuoteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, lineItems, taxPercent = 0, validUntil, notes, status = "draft" } = parsed.data;
  const items = lineItems as Array<{ description: string; quantity: number; unitPrice: number; total?: number }>;
  const { subtotal, total } = calcTotals(items, taxPercent);

  const [quote] = await db.insert(quotesTable).values({
    projectId: id,
    title,
    lineItems: items as unknown as Record<string, unknown>[],
    subtotal: String(subtotal),
    taxPercent: String(taxPercent),
    total: String(total),
    status,
    validUntil: validUntil ?? null,
    notes: notes ?? null,
  }).returning();

  res.status(201).json({
    ...quote,
    lineItems: quote.lineItems as unknown[],
    subtotal: Number(quote.subtotal),
    taxPercent: Number(quote.taxPercent),
    total: Number(quote.total),
  });
});

// Admin — update quote
router.patch("/quotes/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const parsed = UpdateQuoteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const existing = (await db.select().from(quotesTable).where(eq(quotesTable.id, id)))[0];
  if (!existing) { res.status(404).json({ error: "Quote not found" }); return; }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title != null) updates.title = parsed.data.title;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.validUntil !== undefined) updates.validUntil = parsed.data.validUntil;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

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

  const [updated] = await db.update(quotesTable).set(updates).where(eq(quotesTable.id, id)).returning();
  res.json({
    ...updated,
    lineItems: updated.lineItems as unknown[],
    subtotal: Number(updated.subtotal),
    taxPercent: Number(updated.taxPercent),
    total: Number(updated.total),
  });
});

// Client — accept quote
router.post("/quotes/:id/accept", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, quote.projectId));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  if (project.userId !== req.user.id && !isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const [updated] = await db.update(quotesTable).set({ status: "accepted" }).where(eq(quotesTable.id, id)).returning();
  res.json({
    ...updated,
    lineItems: updated.lineItems as unknown[],
    subtotal: Number(updated.subtotal),
    taxPercent: Number(updated.taxPercent),
    total: Number(updated.total),
  });
});

// Client — reject quote
router.post("/quotes/:id/reject", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, quote.projectId));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  if (project.userId !== req.user.id && !isAdmin(req)) { res.status(403).json({ error: "Forbidden" }); return; }

  const [updated] = await db.update(quotesTable).set({ status: "rejected" }).where(eq(quotesTable.id, id)).returning();
  res.json({
    ...updated,
    lineItems: updated.lineItems as unknown[],
    subtotal: Number(updated.subtotal),
    taxPercent: Number(updated.taxPercent),
    total: Number(updated.total),
  });
});

export default router;
