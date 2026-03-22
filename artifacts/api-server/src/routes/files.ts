import { Router, type IRouter, type Request, type Response } from "express";
import { db, filesTable, projectPermissionsTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

async function canAccess(req: Request, projectId: number): Promise<boolean> {
  if (req.user?.role === "admin") return true;
  const [perm] = await db.select().from(projectPermissionsTable)
    .where(and(eq(projectPermissionsTable.projectId, projectId), eq(projectPermissionsTable.userId, req.user!.id)));
  return !!perm;
}

router.get("/projects/:projectId/files", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(filesTable)
    .where(eq(filesTable.projectId, projectId))
    .orderBy(filesTable.createdAt);
  res.json({ data: items });
});

router.get("/projects/:projectId/files/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(filesTable)
    .where(and(eq(filesTable.id, parseInt(req.params.id)), eq(filesTable.projectId, projectId)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/files/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.delete(filesTable)
    .where(and(eq(filesTable.id, parseInt(req.params.id)), eq(filesTable.projectId, projectId)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  await db.insert(activityLogTable).values({
    projectId,
    actorUserId: req.user?.id,
    actionType: "file_deleted",
    summary: `File "${item.originalFilename}" deleted`,
  });
  res.status(204).send();
});

export default router;
