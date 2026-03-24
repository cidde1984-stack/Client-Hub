import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

function isAdmin(req: Request): boolean {
  if (!req.isAuthenticated()) return false;
  if (ADMIN_USER_ID) {
    return req.user.id === ADMIN_USER_ID;
  }
  return false;
}

router.get("/admin/projects", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const projects = await db
    .select({
      id: projectsTable.id,
      userId: projectsTable.userId,
      title: projectsTable.title,
      description: projectsTable.description,
      projectType: projectsTable.projectType,
      budget: projectsTable.budget,
      deadline: projectsTable.deadline,
      status: projectsTable.status,
      adminNotes: projectsTable.adminNotes,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
      clientName: usersTable.firstName,
      clientEmail: usersTable.email,
    })
    .from(projectsTable)
    .leftJoin(usersTable, eq(projectsTable.userId, usersTable.id))
    .orderBy(desc(projectsTable.createdAt));

  res.json(projects);
});

export default router;
