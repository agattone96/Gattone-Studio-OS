import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectTypesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/project-types", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const types = await db.select().from(projectTypesTable).orderBy(projectTypesTable.name);
  res.json({ data: types });
});

router.get("/project-types/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const id = parseInt(req.params.id as string);
  const [type] = await db.select().from(projectTypesTable).where(eq(projectTypesTable.id, id));
  if (!type) return void res.status(404).json({ error: "Project type not found" });
  res.json({ data: type });
});

router.post("/project-types", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const { name, slug, description } = req.body;
  const [type] = await db.insert(projectTypesTable).values({ name, slug, description }).returning();
  res.status(201).json({ data: type });
});

router.put("/project-types/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const id = parseInt(req.params.id as string);
  const { name, slug, description } = req.body;
  const [type] = await db.update(projectTypesTable).set({ name, slug, description }).where(eq(projectTypesTable.id, id)).returning();
  if (!type) return void res.status(404).json({ error: "Not found" });
  res.json({ data: type });
});

router.delete("/project-types/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const id = parseInt(req.params.id as string);
  await db.delete(projectTypesTable).where(eq(projectTypesTable.id, id));
  res.status(204).send();
});

export default router;
