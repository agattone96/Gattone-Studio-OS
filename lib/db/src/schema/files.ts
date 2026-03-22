import { integer, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { projectsTable } from "./projects";
import { usersTable } from "./auth";

export const filesTable = pgTable("files", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  uploadedByUserId: varchar("uploaded_by_user_id").references(() => usersTable.id),
  originalFilename: varchar("original_filename", { length: 500 }).notNull(),
  storedFilename: varchar("stored_filename", { length: 500 }).notNull(),
  storagePath: varchar("storage_path", { length: 1000 }).notNull(),
  mimeType: varchar("mime_type", { length: 255 }),
  fileSize: integer("file_size"),
  visibility: varchar("visibility", { length: 50 }).notNull().default("project"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type File = typeof filesTable.$inferSelect;
