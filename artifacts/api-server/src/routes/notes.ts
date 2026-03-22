import { Router, type IRouter, type Request, type Response } from "express";
import { db, notesTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { canRead, canWrite } from "../lib/projectAccess";

const router: IRouter = Router();

async function logActivity(projectId: number, actorUserId: string | undefined, actionType: string, summary: string) {
  await db.insert(activityLogTable).values({ projectId, actorUserId, actionType, summary });
}

router.get("/projects/:projectId/notes", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(notesTable)
    .where(eq(notesTable.projectId, projectId))
    .orderBy(notesTable.createdAt);
  res.json({ data: items });
});

router.get("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(notesTable)
    .where(and(eq(notesTable.id, parseInt(req.params.id as string)), eq(notesTable.projectId, projectId)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/notes", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { noteType, title, body } = req.body;
  const [item] = await db.insert(notesTable).values({
    projectId,
    noteType: noteType ?? "general",
    title,
    body,
    createdByUserId: req.user?.id,
  }).returning();
  await logActivity(projectId, req.user?.id, "note_created", `Note "${item.title ?? "Untitled"}" created`);
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { noteType, title, body } = req.body;
  const [item] = await db.update(notesTable)
    .set({ noteType, title, body })
    .where(and(eq(notesTable.id, parseInt(req.params.id as string)), eq(notesTable.projectId, projectId)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  await logActivity(projectId, req.user?.id, "note_updated", `Note "${item.title ?? "Untitled"}" updated`);
  res.json({ data: item });
});

router.delete("/projects/:projectId/notes/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.delete(notesTable)
    .where(and(eq(notesTable.id, parseInt(req.params.id as string)), eq(notesTable.projectId, projectId)))
    .returning();
  if (item) await logActivity(projectId, req.user?.id, "note_deleted", `Note deleted`);
  res.status(204).send();
});

export default router;
