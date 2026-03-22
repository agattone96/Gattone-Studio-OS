import { Router, type IRouter, type Request, type Response } from "express";
import { db, milestonesTable, projectPermissionsTable } from "@workspace/db";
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

router.get("/projects/:projectId/milestones", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(milestonesTable).where(eq(milestonesTable.projectId, projectId)).orderBy(milestonesTable.sortOrder);
  res.json({ data: items });
});

router.get("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(milestonesTable).where(eq(milestonesTable.id, parseInt(req.params.id)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/milestones", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, targetDate, status, sortOrder } = req.body;
  const [item] = await db
    .insert(milestonesTable)
    .values({
      projectId,
      title,
      description,
      targetDate: targetDate ? new Date(targetDate) : null,
      status: status ?? "pending",
      sortOrder: sortOrder ?? 0,
      createdByUserId: req.user?.id,
    })
    .returning();
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, targetDate, status, sortOrder } = req.body;
  const [item] = await db
    .update(milestonesTable)
    .set({ title, description, targetDate: targetDate ? new Date(targetDate) : null, status, sortOrder })
    .where(eq(milestonesTable.id, parseInt(req.params.id)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  await db.delete(milestonesTable).where(eq(milestonesTable.id, parseInt(req.params.id)));
  res.status(204).send();
});

export default router;
