import { type Request } from "express";
import { db, projectPermissionsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

export async function getProjectPermission(
  req: Request,
  projectId: number,
): Promise<{ accessLevel: string } | null> {
  if (!req.isAuthenticated()) return null;
  if (req.user?.role === "admin") return { accessLevel: "admin" };
  const [perm] = await db
    .select({ accessLevel: projectPermissionsTable.accessLevel })
    .from(projectPermissionsTable)
    .where(
      and(
        eq(projectPermissionsTable.projectId, projectId),
        eq(projectPermissionsTable.userId, req.user!.id as string),
      ),
    );
  return perm ?? null;
}

export async function canRead(req: Request, projectId: number): Promise<boolean> {
  const perm = await getProjectPermission(req, projectId);
  return perm !== null;
}

export async function canWrite(req: Request, projectId: number): Promise<boolean> {
  const perm = await getProjectPermission(req, projectId);
  if (!perm) return false;
  return perm.accessLevel === "admin" || perm.accessLevel === "editor";
}
