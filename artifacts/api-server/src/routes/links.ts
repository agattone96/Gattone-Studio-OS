import { Router, type IRouter, type Request, type Response } from "express";
import { db, linksTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { canRead, canWrite } from "../lib/projectAccess";

const router: IRouter = Router();

async function logActivity(projectId: number, actorUserId: string | undefined, actionType: string, summary: string) {
  await db.insert(activityLogTable).values({ projectId, actorUserId, actionType, summary });
}

router.get("/projects/:projectId/links", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(linksTable)
    .where(eq(linksTable.projectId, projectId))
    .orderBy(linksTable.createdAt);
  res.json({ data: items });
});

router.get("/projects/:projectId/links/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canRead(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.select().from(linksTable)
    .where(and(eq(linksTable.id, parseInt(req.params.id as string)), eq(linksTable.projectId, projectId)));
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.post("/projects/:projectId/links", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { label, url, linkType } = req.body;
  const [item] = await db.insert(linksTable).values({
    projectId,
    label,
    url,
    linkType: linkType ?? "general",
    createdByUserId: req.user?.id,
  }).returning();
  await logActivity(projectId, req.user?.id, "link_created", `Link "${item.label}" added`);
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/links/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { label, url, linkType } = req.body;
  const [item] = await db.update(linksTable)
    .set({ label, url, linkType })
    .where(and(eq(linksTable.id, parseInt(req.params.id as string)), eq(linksTable.projectId, projectId)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/links/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canWrite(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const [item] = await db.delete(linksTable)
    .where(and(eq(linksTable.id, parseInt(req.params.id as string)), eq(linksTable.projectId, projectId)))
    .returning();
  if (item) await logActivity(projectId, req.user?.id, "link_deleted", `Link "${item.label}" removed`);
  res.status(204).send();
});

export default router;
