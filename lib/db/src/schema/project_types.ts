import { pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const projectTypesTable = pgTable("project_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProjectTypeSchema = createInsertSchema(projectTypesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type ProjectType = typeof projectTypesTable.$inferSelect;
export type InsertProjectType = typeof insertProjectTypeSchema._type;
