import { Router, type IRouter, type Request, type Response } from "express";
import {
  db,
  projectsTable,
  brandsTable,
  projectTypesTable,
  projectTagsTable,
  tagsTable,
  projectPermissionsTable,
  statusHistoryTable,
  activityLogTable,
} from "@workspace/db";
import { eq, and, ilike, or, inArray, sql } from "drizzle-orm";

const router: IRouter = Router();

function isAdmin(req: Request): boolean {
  return req.isAuthenticated() && req.user?.role === "admin";
}

async function getAccessibleProjectIds(userId: string): Promise<number[]> {
  const perms = await db
    .select({ projectId: projectPermissionsTable.projectId })
    .from(projectPermissionsTable)
    .where(eq(projectPermissionsTable.userId, userId));
  return perms.map((p) => p.projectId);
}

async function enrichProject(project: typeof projectsTable.$inferSelect) {
  const [brand] = project.brandId
    ? await db.select().from(brandsTable).where(eq(brandsTable.id, project.brandId))
    : [null];
  const [projectType] = project.projectTypeId
    ? await db.select().from(projectTypesTable).where(eq(projectTypesTable.id, project.projectTypeId))
    : [null];
  const tagRows = await db
    .select({ tag: tagsTable })
    .from(projectTagsTable)
    .innerJoin(tagsTable, eq(projectTagsTable.tagId, tagsTable.id))
    .where(eq(projectTagsTable.projectId, project.id));
  return { ...project, brand: brand ?? null, projectType: projectType ?? null, tags: tagRows.map((r) => r.tag) };
}

async function logActivity(
  projectId: number,
  actorUserId: string | undefined,
  actionType: string,
  summary: string,
) {
  await db.insert(activityLogTable).values({ projectId, actorUserId, actionType, summary });
}

router.get("/projects", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });

  const { status, brandId, typeId, priority, search, includeArchived } = req.query;

  let query = db
    .select()
    .from(projectsTable)
    .$dynamic();

  const conditions = [];

  if (!isAdmin(req)) {
    const accessibleIds = await getAccessibleProjectIds(req.user!.id);
    if (accessibleIds.length === 0) {
      return void res.json({ data: [] });
    }
    conditions.push(inArray(projectsTable.id, accessibleIds));
  }

  if (!includeArchived || includeArchived === "false") {
    conditions.push(sql`${projectsTable.status} != 'archived'`);
  }

  if (status) conditions.push(eq(projectsTable.status, status as string));
  if (brandId) conditions.push(eq(projectsTable.brandId, parseInt(brandId as string)));
  if (typeId) conditions.push(eq(projectsTable.projectTypeId, parseInt(typeId as string)));
  if (priority) conditions.push(eq(projectsTable.priority, priority as string));
  if (search) {
    conditions.push(
      or(
        ilike(projectsTable.name, `%${search}%`),
        ilike(projectsTable.summary, `%${search}%`),
      )!,
    );
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const projects = await query.orderBy(projectsTable.updatedAt);
  const enriched = await Promise.all(projects.map(enrichProject));
  res.json({ data: enriched });
});

router.get("/projects/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const id = parseInt(req.params.id as string);
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) return void res.status(404).json({ error: "Project not found" });

  if (!isAdmin(req)) {
    const accessible = await getAccessibleProjectIds(req.user!.id);
    if (!accessible.includes(id)) return void res.status(403).json({ error: "Forbidden" });
  }

  res.json({ data: await enrichProject(project) });
});

router.post("/projects", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const { name, shortTitle, summary, purpose, desiredOutcome, projectTypeId, brandId, priority, status, currentFocus, nextStep, dueDate } = req.body;
  const [project] = await db
    .insert(projectsTable)
    .values({
      name,
      shortTitle,
      summary,
      purpose,
      desiredOutcome,
      projectTypeId,
      brandId,
      priority: priority ?? "medium",
      status: status ?? "idea",
      currentFocus,
      nextStep,
      dueDate: dueDate ? new Date(dueDate) : null,
      ownerUserId: req.user!.id,
    })
    .returning();
  await db
    .insert(projectPermissionsTable)
    .values({ projectId: project.id, userId: req.user!.id, accessLevel: "editor" })
    .onConflictDoNothing();
  await logActivity(project.id, req.user?.id, "project_created", `Project "${project.name}" created`);
  res.status(201).json({ data: await enrichProject(project) });
});

router.put("/projects/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return void res.status(401).json({ error: "Unauthorized" });
  const id = parseInt(req.params.id as string);

  if (!isAdmin(req)) {
    const accessible = await getAccessibleProjectIds(req.user!.id);
    if (!accessible.includes(id)) return void res.status(403).json({ error: "Forbidden" });
  }

  const [existing] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!existing) return void res.status(404).json({ error: "Project not found" });

  const updates: Partial<typeof projectsTable.$inferInsert> = {};
  const fields = [
    "name", "shortTitle", "summary", "longDescription", "purpose", "desiredOutcome",
    "projectTypeId", "brandId", "ownerUserId", "priority", "status", "currentPhase",
    "currentFocus", "whyItMatters", "risksBlockers", "dependencies", "nextStep",
    "currentBottleneck", "reviewState", "effortLevel", "completionPercentage",
    "visualDirection", "referencesText", "workflowPipelineNotes", "technicalNotes",
    "structureNotes", "strategyNotes", "finalOutcome", "lessonsLearned", "reusableParts",
  ] as const;

  for (const f of fields) {
    if (req.body[f] !== undefined) (updates as Record<string, unknown>)[f] = req.body[f];
  }

  if (req.body.dueDate !== undefined) updates.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
  if (req.body.targetLaunchDate !== undefined) updates.targetLaunchDate = req.body.targetLaunchDate ? new Date(req.body.targetLaunchDate) : null;

  if (req.body.status && req.body.status !== existing.status) {
    await db.insert(statusHistoryTable).values({
      projectId: id,
      oldStatus: existing.status,
      newStatus: req.body.status,
      changedByUserId: req.user?.id,
    });
    await logActivity(id, req.user?.id, "status_changed", `Status changed from "${existing.status}" to "${req.body.status}"`);
  }

  const [project] = await db.update(projectsTable).set(updates).where(eq(projectsTable.id, id)).returning();
  await logActivity(id, req.user?.id, "project_updated", `Project "${project.name}" updated`);
  res.json({ data: await enrichProject(project) });
});

router.delete("/projects/:id", async (req: Request, res: Response) => {
  if (!isAdmin(req)) return void res.status(403).json({ error: "Admin only" });
  const id = parseInt(req.params.id as string);
  await db.delete(projectsTable).where(eq(projectsTable.id, id));
  res.status(204).send();
});

router.patch("/projects/:id/archive", async (req: Request, res: Response) => {
  if (!isAdmin(req)) return void res.status(403).json({ error: "Admin only" });
  const id = parseInt(req.params.id as string);
  const { archiveNotes } = req.body;
  const [existing] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!existing) return void res.status(404).json({ error: "Not found" });
  const [project] = await db
    .update(projectsTable)
    .set({ status: "archived", archiveNotes, archivedAt: new Date() })
    .where(eq(projectsTable.id, id))
    .returning();
  await db.insert(statusHistoryTable).values({
    projectId: id,
    oldStatus: existing.status,
    newStatus: "archived",
    changedByUserId: req.user?.id,
  });
  await logActivity(id, req.user?.id, "project_archived", `Project "${project.name}" archived`);
  res.json({ data: await enrichProject(project) });
});

router.patch("/projects/:id/restore", async (req: Request, res: Response) => {
  if (!isAdmin(req)) return void res.status(403).json({ error: "Admin only" });
  const id = parseInt(req.params.id as string);
  const [existing] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!existing) return void res.status(404).json({ error: "Not found" });
  const [project] = await db
    .update(projectsTable)
    .set({ status: "planned", archivedAt: null })
    .where(eq(projectsTable.id, id))
    .returning();
  await db.insert(statusHistoryTable).values({
    projectId: id,
    oldStatus: existing.status,
    newStatus: "planned",
    changedByUserId: req.user?.id,
  });
  await logActivity(id, req.user?.id, "project_restored", `Project "${project.name}" restored`);
  res.json({ data: await enrichProject(project) });
});

export default router;
