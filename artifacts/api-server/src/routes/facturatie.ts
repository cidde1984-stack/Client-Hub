import { Router, type IRouter, type Request, type Response } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { db, fpUsersTable, fpCompanyDataTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const FP_COOKIE = "fp_sid";
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;

interface FpSessionData {
  fpUser: { id: number; email: string; role: string };
}

async function createFpSession(data: FpSessionData): Promise<string> {
  const sid = "fp_" + crypto.randomBytes(32).toString("hex");
  await db.insert(sessionsTable).values({
    sid,
    sess: data as unknown as Record<string, unknown>,
    expire: new Date(Date.now() + SESSION_TTL),
  });
  return sid;
}

async function getFpSession(req: Request): Promise<FpSessionData | null> {
  const sid = req.cookies?.[FP_COOKIE];
  if (!sid) return null;
  const [row] = await db.select().from(sessionsTable).where(eq(sessionsTable.sid, sid));
  if (!row || row.expire < new Date()) {
    if (row) await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
    return null;
  }
  return row.sess as unknown as FpSessionData;
}

function setFpCookie(res: Response, sid: string) {
  res.cookie(FP_COOKIE, sid, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL,
    sameSite: "lax",
    path: "/",
  });
}

// POST /api/fp/auth/login
router.post("/fp/auth/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: "Email en wachtwoord vereist" }); return; }

  const [user] = await db.select().from(fpUsersTable).where(eq(fpUsersTable.email, email.toLowerCase().trim()));
  if (!user) { res.status(401).json({ error: "Ongeldig e-mailadres of wachtwoord" }); return; }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) { res.status(401).json({ error: "Ongeldig e-mailadres of wachtwoord" }); return; }

  const sid = await createFpSession({ fpUser: { id: user.id, email: user.email, role: user.role } });
  setFpCookie(res, sid);
  res.json({ id: user.id, email: user.email, role: user.role });
});

// POST /api/fp/auth/logout
router.post("/fp/auth/logout", async (req: Request, res: Response) => {
  const sid = req.cookies?.[FP_COOKIE];
  if (sid) {
    await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
    res.clearCookie(FP_COOKIE, { path: "/" });
  }
  res.json({ ok: true });
});

// GET /api/fp/auth/me
router.get("/fp/auth/me", async (req: Request, res: Response) => {
  const session = await getFpSession(req);
  if (!session?.fpUser) { res.status(401).json({ error: "Niet ingelogd" }); return; }
  res.json(session.fpUser);
});

// GET /api/fp/data
router.get("/fp/data", async (req: Request, res: Response) => {
  const session = await getFpSession(req);
  if (!session?.fpUser) { res.status(401).json({ error: "Niet ingelogd" }); return; }

  let [row] = await db.select().from(fpCompanyDataTable).limit(1);
  if (!row) {
    [row] = await db.insert(fpCompanyDataTable).values({ data: {}, updatedAt: new Date() }).returning();
  }
  res.json({ data: row.data, updatedAt: row.updatedAt });
});

// PUT /api/fp/data
router.put("/fp/data", async (req: Request, res: Response) => {
  const session = await getFpSession(req);
  if (!session?.fpUser) { res.status(401).json({ error: "Niet ingelogd" }); return; }

  const { data } = req.body;
  if (!data || typeof data !== "object") { res.status(400).json({ error: "Ongeldige data" }); return; }

  let [row] = await db.select().from(fpCompanyDataTable).limit(1);
  if (!row) {
    [row] = await db.insert(fpCompanyDataTable).values({ data, updatedAt: new Date() }).returning();
  } else {
    [row] = await db.update(fpCompanyDataTable).set({ data, updatedAt: new Date() }).where(eq(fpCompanyDataTable.id, row.id)).returning();
  }
  res.json({ data: row.data, updatedAt: row.updatedAt });
});

// GET /api/fp/data/updated-at — check if there is newer data (for polling)
router.get("/fp/data/updated-at", async (req: Request, res: Response) => {
  const session = await getFpSession(req);
  if (!session?.fpUser) { res.status(401).json({ error: "Niet ingelogd" }); return; }

  const [row] = await db.select({ updatedAt: fpCompanyDataTable.updatedAt }).from(fpCompanyDataTable).limit(1);
  res.json({ updatedAt: row?.updatedAt ?? null });
});

export default router;
