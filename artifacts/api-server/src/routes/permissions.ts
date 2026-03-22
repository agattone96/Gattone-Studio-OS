import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectPermissionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/projects/:projectId/permissions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const projectId = parseInt(req.params.projectId as string);
  const perms = await db.select().from(projectPermissionsTable).where(eq(projectPermissionsTable.projectId, projectId));
  res.json({ data: perms });
});

router.post("/projects/:projectId/permissions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const projectId = parseInt(req.params.projectId as string);
  const { userId, accessLevel } = req.body;
  const [perm] = await db
    .insert(projectPermissionsTable)
    .values({ projectId, userId, accessLevel: accessLevel ?? "viewer" })
    .returning();
  res.status(201).json({ data: perm });
});

router.delete("/projects/:projectId/permissions/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  await db.delete(projectPermissionsTable).where(eq(projectPermissionsTable.id, parseInt(req.params.id as string)));
  res.status(204).send();
});

export default router;
