import { Router, type IRouter, type Request, type Response } from "express";
import { db, activityLogTable, statusHistoryTable, decisionLogTable, projectPermissionsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

async function canAccess(req: Request, projectId: number): Promise<boolean> {
  if (!req.isAuthenticated()) return false;
  if (req.user?.role === "admin") return true;
  const [perm] = await db
    .select()
    .from(projectPermissionsTable)
    .where(and(eq(projectPermissionsTable.projectId, projectId), eq(projectPermissionsTable.userId, req.user!.id as string)));
  return !!perm;
}

router.get("/projects/:projectId/activity", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(activityLogTable).where(eq(activityLogTable.projectId, projectId)).orderBy(desc(activityLogTable.createdAt)).limit(100);
  res.json({ data: items });
});

router.get("/projects/:projectId/status-history", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(statusHistoryTable).where(eq(statusHistoryTable.projectId, projectId)).orderBy(desc(statusHistoryTable.createdAt));
  res.json({ data: items });
});

router.get("/projects/:projectId/decision-log", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(decisionLogTable).where(eq(decisionLogTable.projectId, projectId)).orderBy(desc(decisionLogTable.createdAt));
  res.json({ data: items });
});

router.post("/projects/:projectId/decision-log", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, decisionText, rationale } = req.body;
  const [item] = await db
    .insert(decisionLogTable)
    .values({ projectId, title, decisionText, rationale, createdByUserId: req.user?.id })
    .returning();
  res.status(201).json({ data: item });
});

export default router;
