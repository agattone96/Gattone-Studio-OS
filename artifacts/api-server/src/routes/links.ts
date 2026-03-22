import { Router, type IRouter, type Request, type Response } from "express";
import { db, linksTable, projectPermissionsTable } from "@workspace/db";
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

router.get("/projects/:projectId/links", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const items = await db.select().from(linksTable).where(eq(linksTable.projectId, projectId)).orderBy(linksTable.createdAt);
  res.json({ data: items });
});

router.post("/projects/:projectId/links", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { label, url, linkType } = req.body;
  const [item] = await db
    .insert(linksTable)
    .values({ projectId, label, url, linkType: linkType ?? "general", createdByUserId: req.user?.id })
    .returning();
  res.status(201).json({ data: item });
});

router.put("/projects/:projectId/links/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const { label, url, linkType } = req.body;
  const [item] = await db
    .update(linksTable)
    .set({ label, url, linkType })
    .where(eq(linksTable.id, parseInt(req.params.id)))
    .returning();
  if (!item) return void res.status(404).json({ error: "Not found" });
  res.json({ data: item });
});

router.delete("/projects/:projectId/links/:id", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  await db.delete(linksTable).where(eq(linksTable.id, parseInt(req.params.id)));
  res.status(204).send();
});

export default router;
