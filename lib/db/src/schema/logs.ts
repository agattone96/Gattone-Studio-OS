import { integer, jsonb, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { projectsTable } from "./projects";
import { usersTable } from "./auth";

export const activityLogTable = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  actorUserId: varchar("actor_user_id").references(() => usersTable.id),
  actionType: varchar("action_type", { length: 100 }).notNull(),
  summary: text("summary"),
  metadataJson: jsonb("metadata_json"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const decisionLogTable = pgTable("decision_log", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 500 }).notNull(),
  decisionText: text("decision_text").notNull(),
  rationale: text("rationale"),
  createdByUserId: varchar("created_by_user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const statusHistoryTable = pgTable("status_history", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  oldStatus: varchar("old_status", { length: 50 }),
  newStatus: varchar("new_status", { length: 50 }).notNull(),
  changedByUserId: varchar("changed_by_user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDecisionLogSchema = createInsertSchema(decisionLogTable).omit({ id: true, createdAt: true });
export type ActivityLog = typeof activityLogTable.$inferSelect;
export type DecisionLog = typeof decisionLogTable.$inferSelect;
export type StatusHistory = typeof statusHistoryTable.$inferSelect;
export type InsertDecisionLog = typeof insertDecisionLogSchema._type;
