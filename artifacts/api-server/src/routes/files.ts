import { Router, type IRouter, type Request, type Response } from "express";
import { db, filesTable, projectPermissionsTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

async function canAccess(req: Request, projectId: number): Promise<boolean> {
  if (req.user?.role === "admin") return true;
  const [perm] = await db.select().from(projectPermissionsTable)
    .where(and(eq(projectPermissionsTable.projectId, projectId), eq(projectPermissionsTable.userId, req.user!.id as string)));
  return !!perm;
}

router.get("/projects/:projectId/files", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(filesTable)
    .where(eq(filesTable.projectId, projectId))
    .orderBy(filesTable.createdAt);
  res.json({ data: items });
});

router.get("/projects/:projectId/files/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(filesTable)
    .where(and(eq(filesTable.id, parseInt(req.params.id as string)), eq(filesTable.projectId, projectId)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/files", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (req.user?.role !== "admin") return void res.status(403).json({ error: "Admin only" });
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { originalFilename, storedFilename, storagePath, mimeType, fileSize, visibility } = req.body;
  const [item] = await db.insert(filesTable).values({
    projectId,
    uploadedByUserId: req.user?.id,
    originalFilename,
    storedFilename,
    storagePath,
    mimeType: mimeType ?? null,
    fileSize: fileSize ?? null,
    visibility: visibility ?? "private",
  }).returning();
  await db.insert(activityLogTable).values({
    projectId,
    actorUserId: req.user?.id,
    actionType: "file_created",
    summary: `File "${originalFilename}" added`,
  });
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/files/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (req.user?.role !== "admin") return void res.status(403).json({ error: "Admin only" });
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { originalFilename, visibility } = req.body;
  const [item] = await db.update(filesTable)
    .set({
      ...(originalFilename !== undefined && { originalFilename }),
      ...(visibility !== undefined && { visibility }),
    })
    .where(and(eq(filesTable.id, parseInt(req.params.id as string)), eq(filesTable.projectId, projectId)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/files/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.delete(filesTable)
    .where(and(eq(filesTable.id, parseInt(req.params.id as string)), eq(filesTable.projectId, projectId)))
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
