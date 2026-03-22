import { Router, type IRouter, type Request, type Response } from "express";
import { db, brandsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/brands", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const brands = await db.select().from(brandsTable).orderBy(brandsTable.name);
  res.json({ data: brands });
});

router.get("/brands/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const id = parseInt(req.params.id as string);
  const [brand] = await db.select().from(brandsTable).where(eq(brandsTable.id, id));
  if (!brand) return void res.status(404).json({ error: "Brand not found" });
  res.json({ data: brand });
});

router.post("/brands", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const { name, slug, description, isBuiltin } = req.body;
  const [brand] = await db.insert(brandsTable).values({ name, slug, description, isBuiltin }).returning();
  res.status(201).json({ data: brand });
});

router.put("/brands/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const id = parseInt(req.params.id as string);
  const { name, slug, description, isBuiltin } = req.body;
  const [brand] = await db.update(brandsTable).set({ name, slug, description, isBuiltin }).where(eq(brandsTable.id, id)).returning();
  if (!brand) return void res.status(404).json({ error: "Brand not found" });
  res.json({ data: brand });
});

router.delete("/brands/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return void res.status(403).json({ error: "Admin only" });
  }
  const id = parseInt(req.params.id as string);
  await db.delete(brandsTable).where(eq(brandsTable.id, id));
  res.status(204).send();
});

export default router;
