import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectsTable, commentsTable, projectFilesTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import multer from "multer";
import {
  CreateProjectBody,
  UpdateProjectBody,
  CreateProjectCommentBody,
} from "@workspace/api-zod";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

function isAdmin(req: Request): boolean {
  if (!req.isAuthenticated()) return false;
  if (ADMIN_USER_ID) {
    return req.user.id === ADMIN_USER_ID;
  }
  return false;
}

router.get("/projects", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const projects = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.userId, req.user.id))
    .orderBy(desc(projectsTable.createdAt));

  res.json(projects);
});

router.post("/projects", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { title, description, projectType, budget, deadline } = parsed.data;

  const [project] = await db
    .insert(projectsTable)
    .values({
      userId: req.user.id,
      title,
      description,
      projectType,
      budget: budget ?? null,
      deadline: deadline ?? null,
      status: "submitted",
    })
    .returning();

  res.status(201).json(project);
});

router.get("/projects/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const comments = await db
    .select({
      id: commentsTable.id,
      projectId: commentsTable.projectId,
      userId: commentsTable.userId,
      content: commentsTable.content,
      isAdmin: commentsTable.isAdmin,
      createdAt: commentsTable.createdAt,
      authorName: usersTable.firstName,
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.userId, usersTable.id))
    .where(eq(commentsTable.projectId, id))
    .orderBy(commentsTable.createdAt);

  const files = await db
    .select({
      id: projectFilesTable.id,
      projectId: projectFilesTable.projectId,
      userId: projectFilesTable.userId,
      filename: projectFilesTable.filename,
      originalName: projectFilesTable.originalName,
      mimeType: projectFilesTable.mimeType,
      size: projectFilesTable.size,
      createdAt: projectFilesTable.createdAt,
    })
    .from(projectFilesTable)
    .where(eq(projectFilesTable.projectId, id))
    .orderBy(projectFilesTable.createdAt);

  res.json({
    ...project,
    comments: comments.map(c => ({
      ...c,
      authorName: c.authorName ?? null,
    })),
    files: files.map(f => ({
      ...f,
      url: `/api/projects/${id}/files/${f.id}/download`,
    })),
  });
});

router.patch("/projects/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!isAdmin(req)) {
    res.status(403).json({ error: "Forbidden — admin only" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.adminNotes !== undefined) updates.adminNotes = parsed.data.adminNotes;
  if (parsed.data.title !== undefined && parsed.data.title !== null) updates.title = parsed.data.title;
  if (parsed.data.description !== undefined && parsed.data.description !== null) updates.description = parsed.data.description;

  const [updated] = await db
    .update(projectsTable)
    .set(updates)
    .where(eq(projectsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json(updated);
});

router.get("/projects/:id/comments", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const comments = await db
    .select({
      id: commentsTable.id,
      projectId: commentsTable.projectId,
      userId: commentsTable.userId,
      content: commentsTable.content,
      isAdmin: commentsTable.isAdmin,
      createdAt: commentsTable.createdAt,
      authorName: usersTable.firstName,
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.userId, usersTable.id))
    .where(eq(commentsTable.projectId, id))
    .orderBy(commentsTable.createdAt);

  res.json(comments.map(c => ({ ...c, authorName: c.authorName ?? null })));
});

router.post("/projects/:id/comments", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const parsed = CreateProjectCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [comment] = await db
    .insert(commentsTable)
    .values({
      projectId: id,
      userId: req.user.id,
      content: parsed.data.content,
      isAdmin: isAdmin(req),
    })
    .returning();

  res.status(201).json({
    ...comment,
    authorName: req.user.firstName ?? null,
  });
});

router.get("/projects/:id/files", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const files = await db
    .select({
      id: projectFilesTable.id,
      projectId: projectFilesTable.projectId,
      userId: projectFilesTable.userId,
      filename: projectFilesTable.filename,
      originalName: projectFilesTable.originalName,
      mimeType: projectFilesTable.mimeType,
      size: projectFilesTable.size,
      createdAt: projectFilesTable.createdAt,
    })
    .from(projectFilesTable)
    .where(eq(projectFilesTable.projectId, id))
    .orderBy(projectFilesTable.createdAt);

  res.json(files.map(f => ({ ...f, url: `/api/projects/${id}/files/${f.id}/download` })));
});

router.post("/projects/:id/upload", upload.single("file"), async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: "No file provided" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const filename = `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const dataBase64 = req.file.buffer.toString("base64");

  const [file] = await db
    .insert(projectFilesTable)
    .values({
      projectId: id,
      userId: req.user.id,
      filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      data: dataBase64,
    })
    .returning({
      id: projectFilesTable.id,
      projectId: projectFilesTable.projectId,
      userId: projectFilesTable.userId,
      filename: projectFilesTable.filename,
      originalName: projectFilesTable.originalName,
      mimeType: projectFilesTable.mimeType,
      size: projectFilesTable.size,
      createdAt: projectFilesTable.createdAt,
    });

  res.status(201).json({
    ...file,
    url: `/api/projects/${id}/files/${file.id}/download`,
  });
});

router.get("/projects/:id/files/:fileId/download", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  const fileId = parseInt(req.params.fileId);
  if (isNaN(id) || isNaN(fileId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (project.userId !== req.user.id && !isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [file] = await db
    .select()
    .from(projectFilesTable)
    .where(eq(projectFilesTable.id, fileId));

  if (!file || file.projectId !== id) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  if (!file.data) {
    res.status(404).json({ error: "File data not available" });
    return;
  }

  const buffer = Buffer.from(file.data, "base64");
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${file.originalName}"`);
  res.setHeader("Content-Length", buffer.length);
  res.send(buffer);
});

export default router;
