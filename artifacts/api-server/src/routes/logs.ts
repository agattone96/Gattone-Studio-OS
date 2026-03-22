import { Router, type IRouter, type Request, type Response } from "express";
import { db, activityLogTable, statusHistoryTable, decisionLogTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { canRead, canWrite } from "../lib/projectAccess";

const router: IRouter = Router();

router.get("/projects/:projectId/activity", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(activityLogTable).where(eq(activityLogTable.projectId, projectId)).orderBy(desc(activityLogTable.createdAt)).limit(100);
  res.json({ data: items });
});

router.get("/projects/:projectId/status-history", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(statusHistoryTable).where(eq(statusHistoryTable.projectId, projectId)).orderBy(desc(statusHistoryTable.createdAt));
  res.json({ data: items });
});

router.get("/projects/:projectId/decision-log", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(decisionLogTable).where(eq(decisionLogTable.projectId, projectId)).orderBy(desc(decisionLogTable.createdAt));
  res.json({ data: items });
});

router.post("/projects/:projectId/decision-log", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { title, decisionText, rationale } = req.body;
  const [item] = await db
    .insert(decisionLogTable)
    .values({ projectId, title, decisionText, rationale, createdByUserId: req.user?.id })
    .returning();
  res.status(201).json({ data: item });
});

export default router;
