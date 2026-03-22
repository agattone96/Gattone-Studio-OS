import { integer, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { projectsTable } from "./projects";
import { usersTable } from "./auth";

export const notesTable = pgTable("notes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  noteType: varchar("note_type", { length: 100 }).notNull().default("general"),
  title: varchar("title", { length: 500 }),
  body: text("body").notNull(),
  createdByUserId: varchar("created_by_user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertNoteSchema = createInsertSchema(notesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type Note = typeof notesTable.$inferSelect;
export type InsertNote = typeof insertNoteSchema._type;
