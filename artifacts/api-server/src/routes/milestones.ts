import { Router, type IRouter, type Request, type Response } from "express";
import { db, milestonesTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { canRead, canWrite } from "../lib/projectAccess";

const router: IRouter = Router();

async function logActivity(projectId: number, actorUserId: string | undefined, actionType: string, summary: string) {
  await db.insert(activityLogTable).values({ projectId, actorUserId, actionType, summary });
}

router.get("/projects/:projectId/milestones", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(milestonesTable)
    .where(eq(milestonesTable.projectId, projectId))
    .orderBy(milestonesTable.sortOrder);
  res.json({ data: items });
});

router.get("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(milestonesTable)
    .where(and(eq(milestonesTable.id, parseInt(req.params.id as string)), eq(milestonesTable.projectId, projectId)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/milestones", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, targetDate, status, sortOrder } = req.body;
  const [item] = await db.insert(milestonesTable).values({
    projectId,
    title,
    description,
    targetDate: targetDate ? new Date(targetDate) : null,
    status: status ?? "pending",
    sortOrder: sortOrder ?? 0,
    createdByUserId: req.user?.id,
  }).returning();
  await logActivity(projectId, req.user?.id, "milestone_created", `Milestone "${item.title}" created`);
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, targetDate, status, sortOrder } = req.body;
  const [existing] = await db.select({ status: milestonesTable.status }).from(milestonesTable)
    .where(and(eq(milestonesTable.id, parseInt(req.params.id as string)), eq(milestonesTable.projectId, projectId)));
  const [item] = await db.update(milestonesTable)
    .set({ title, description, targetDate: targetDate ? new Date(targetDate) : null, status, sortOrder })
    .where(and(eq(milestonesTable.id, parseInt(req.params.id as string)), eq(milestonesTable.projectId, projectId)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  if (status === "completed" && existing?.status !== "completed") {
    await logActivity(projectId, req.user?.id, "milestone_completed", `Milestone "${item.title}" completed`);
  } else {
    await logActivity(projectId, req.user?.id, "milestone_updated", `Milestone "${item.title}" updated`);
  }
  res.json({ data: item });
});

router.delete("/projects/:projectId/milestones/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.delete(milestonesTable)
    .where(and(eq(milestonesTable.id, parseInt(req.params.id as string)), eq(milestonesTable.projectId, projectId)))
    .returning();
  if (item) await logActivity(projectId, req.user?.id, "milestone_deleted", `Milestone "${item.title}" deleted`);
  res.status(204).send();
});

export default router;
