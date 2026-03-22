import { Router, type IRouter, type Request, type Response } from "express";
import { db, notesTable, projectPermissionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

async function canAccess(req: Request, projectId: number): Promise<boolean> {
  if (!req.isAuthenticated()) return false;
  if (req.user?.role === "admin") return true;
  const [perm] = await db
    .select()
    .from(projectPermissionsTable)
    .where(and(eq(projectPermissionsTable.projectId, projectId), eq(projectPermissionsTable.userId, req.user!.id)));
  return !!perm;
}

router.get("/projects/:projectId/notes", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(notesTable).where(eq(notesTable.projectId, projectId)).orderBy(notesTable.createdAt);
  res.json({ data: items });
});

router.get("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(notesTable).where(eq(notesTable.id, parseInt(req.params.id)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/notes", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { noteType, title, body } = req.body;
  const [item] = await db
    .insert(notesTable)
    .values({ projectId, noteType: noteType ?? "general", title, body, createdByUserId: req.user?.id })
    .returning();
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { noteType, title, body } = req.body;
  const [item] = await db
    .update(notesTable)
    .set({ noteType, title, body })
    .where(eq(notesTable.id, parseInt(req.params.id)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  await db.delete(notesTable).where(eq(notesTable.id, parseInt(req.params.id)));
  res.status(204).send();
});

export default router;
