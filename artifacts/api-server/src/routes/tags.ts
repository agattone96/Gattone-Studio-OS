import { Router, type IRouter, type Request, type Response } from "express";
import { db, tagsTable, projectTagsTable, projectPermissionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

async function canAccess(req: Request, projectId: number): Promise<boolean> {
  if (req.user?.role === "admin") return true;
  const [perm] = await db.select().from(projectPermissionsTable)
    .where(and(eq(projectPermissionsTable.projectId, projectId), eq(projectPermissionsTable.userId, req.user!.id as string)));
  return !!perm;
}

router.get("/tags", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const tags = await db.select().from(tagsTable).orderBy(tagsTable.name);
  res.json({ data: tags });
});

router.get("/tags/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const [tag] = await db.select().from(tagsTable).where(eq(tagsTable.id, parseInt(req.params.id as string)));
  if (!tag) return void res.status(404).json({ error: "Not found" });
  res.json({ data: tag });
});

router.post("/tags", async (req: Request, res: Response) => {
  if (req.user?.role !== "admin") return void res.status(403).json({ error: "Admin only" });
  const { name, slug } = req.body;
  const [tag] = await db.insert(tagsTable).values({ name, slug }).returning();
  res.status(201).json({ data: tag });
});

const updateTagHandler = async (req: Request, res: Response) => {
  if (req.user?.role !== "admin") return void res.status(403).json({ error: "Admin only" });
  const { name, slug } = req.body;
  const [tag] = await db.update(tagsTable)
    .set({ ...(name !== undefined && { name }), ...(slug !== undefined && { slug }) })
    .where(eq(tagsTable.id, parseInt(req.params.id as string)))
    .returning();
  if (!tag) return void res.status(404).json({ error: "Not found" });
  res.json({ data: tag });
};

router.put("/tags/:id", updateTagHandler);
router.patch("/tags/:id", updateTagHandler);

router.delete("/tags/:id", async (req: Request, res: Response) => {
  if (req.user?.role !== "admin") return void res.status(403).json({ error: "Admin only" });
  await db.delete(tagsTable).where(eq(tagsTable.id, parseInt(req.params.id as string)));
  res.status(204).send();
});

router.post("/projects/:projectId/tags/:tagId", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  const tagId = parseInt(req.params.tagId as string);
  await db.insert(projectTagsTable).values({ projectId, tagId }).onConflictDoNothing();
  const [tag] = await db.select().from(tagsTable).where(eq(tagsTable.id, tagId));
  res.json({ data: tag });
});

router.delete("/projects/:projectId/tags/:tagId", async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId as string);
  if (!(await canAccess(req, projectId))) return void res.status(403).json({ error: "Forbidden" });
  await db.delete(projectTagsTable).where(
    and(eq(projectTagsTable.projectId, projectId), eq(projectTagsTable.tagId, parseInt(req.params.tagId as string))),
  );
  res.status(204).send();
});

export default router;
