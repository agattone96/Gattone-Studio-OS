import { Router, type IRouter, type Request, type Response } from "express";
import { db, tasksTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { canRead, canWrite } from "../lib/projectAccess";

const router: IRouter = Router();

async function logActivity(projectId: number, actorUserId: string | undefined, actionType: string, summary: string) {
  await db.insert(activityLogTable).values({ projectId, actorUserId, actionType, summary });
}

router.get("/projects/:projectId/tasks", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const tasks = await db.select().from(tasksTable)
    .where(eq(tasksTable.projectId, projectId))
    .orderBy(tasksTable.sortOrder);
  res.json({ data: tasks });
});

router.get("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [task] = await db.select().from(tasksTable)
    .where(and(eq(tasksTable.id, parseInt(req.params.id as string)), eq(tasksTable.projectId, projectId)));
  if (!task) return void res.status(404).json({ error: "Not found" });
  res.json({ data: task });
});

router.post("/projects/:projectId/tasks", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, status, priority, dueDate, sortOrder } = req.body;
  const [task] = await db.insert(tasksTable).values({
    projectId,
    title,
    description,
    status: status ?? "open",
    priority: priority ?? "medium",
    dueDate: dueDate ? new Date(dueDate) : null,
    sortOrder: sortOrder ?? 0,
    createdByUserId: req.user?.id,
  }).returning();
  await logActivity(projectId, req.user?.id, "task_created", `Task "${task.title}" created`);
  res.status(201).json({ data: task });
});

router.put("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, status, priority, dueDate, sortOrder } = req.body;
  const [existing] = await db.select({ status: tasksTable.status }).from(tasksTable)
    .where(and(eq(tasksTable.id, parseInt(req.params.id as string)), eq(tasksTable.projectId, projectId)));
  const [task] = await db.update(tasksTable)
    .set({ title, description, status, priority, dueDate: dueDate ? new Date(dueDate) : null, sortOrder })
    .where(and(eq(tasksTable.id, parseInt(req.params.id as string)), eq(tasksTable.projectId, projectId)))
    .returning();
  if (!task) return void res.status(404).json({ error: "Not found" });
  if (status === "completed" && existing?.status !== "completed") {
    await logActivity(projectId, req.user?.id, "task_completed", `Task "${task.title}" completed`);
  } else {
    await logActivity(projectId, req.user?.id, "task_updated", `Task "${task.title}" updated`);
  }
  res.json({ data: task });
});

router.delete("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [task] = await db.delete(tasksTable)
    .where(and(eq(tasksTable.id, parseInt(req.params.id as string)), eq(tasksTable.projectId, projectId)))
    .returning();
  if (task) await logActivity(projectId, req.user?.id, "task_deleted", `Task "${task.title}" deleted`);
  res.status(204).send();
});

export default router;
