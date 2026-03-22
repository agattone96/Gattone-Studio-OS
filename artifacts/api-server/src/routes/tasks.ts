import { Router, type IRouter, type Request, type Response } from "express";
import { db, tasksTable, projectPermissionsTable } from "@workspace/db";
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

router.get("/projects/:projectId/tasks", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const tasks = await db.select().from(tasksTable).where(eq(tasksTable.projectId, projectId)).orderBy(tasksTable.sortOrder);
  res.json({ data: tasks });
});

router.get("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, parseInt(req.params.id)));
  if (!task) return void res.status(404).json({ error: "Not found" });
  res.json({ data: task });
});

router.post("/projects/:projectId/tasks", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, status, priority, dueDate, sortOrder } = req.body;
  const [task] = await db
    .insert(tasksTable)
    .values({
      projectId,
      title,
      description,
      status: status ?? "open",
      priority: priority ?? "medium",
      dueDate: dueDate ? new Date(dueDate) : null,
      sortOrder: sortOrder ?? 0,
      createdByUserId: req.user?.id,
    })
    .returning();
  res.status(201).json({ data: task });
});

router.put("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, description, status, priority, dueDate, sortOrder } = req.body;
  const [task] = await db
    .update(tasksTable)
    .set({ title, description, status, priority, dueDate: dueDate ? new Date(dueDate) : null, sortOrder })
    .where(eq(tasksTable.id, parseInt(req.params.id)))
    .returning();
  if (!task) return void res.status(404).json({ error: "Not found" });
  res.json({ data: task });
});

router.delete("/projects/:projectId/tasks/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  await db.delete(tasksTable).where(eq(tasksTable.id, parseInt(req.params.id)));
  res.status(204).send();
});

export default router;
