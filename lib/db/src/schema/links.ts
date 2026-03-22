import { integer, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { projectsTable } from "./projects";
import { usersTable } from "./auth";

export const linksTable = pgTable("links", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 500 }).notNull(),
  url: varchar("url", { length: 2000 }).notNull(),
  linkType: varchar("link_type", { length: 100 }).notNull().default("general"),
  createdByUserId: varchar("created_by_user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLinkSchema = createInsertSchema(linksTable).omit({ id: true, createdAt: true });
export type Link = typeof linksTable.$inferSelect;
export type InsertLink = typeof insertLinkSchema._type;
