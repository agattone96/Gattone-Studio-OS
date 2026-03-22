import { integer, jsonb, pgTable, serial, text, timestamp, varchar, real } from "drizzle-orm/pg-core";
import { projectsTable } from "./projects";
import { usersTable } from "./auth";

export const aiRunsTable = pgTable("ai_runs", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  featureName: varchar("feature_name", { length: 100 }).notNull(),
  inputSnapshot: jsonb("input_snapshot"),
  createdByUserId: varchar("created_by_user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiSuggestionsTable = pgTable("ai_suggestions", {
  id: serial("id").primaryKey(),
  aiRunId: integer("ai_run_id").references(() => aiRunsTable.id, { onDelete: "cascade" }),
  projectId: integer("project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  suggestionType: varchar("suggestion_type", { length: 100 }).notNull(),
  title: varchar("title", { length: 500 }),
  body: text("body"),
  sourceSummary: text("source_summary"),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  rejectedAt: timestamp("rejected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiProjectRelationshipsTable = pgTable("ai_project_relationships", {
  id: serial("id").primaryKey(),
  sourceProjectId: integer("source_project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  relatedProjectId: integer("related_project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  relationshipType: varchar("relationship_type", { length: 100 }).notNull(),
  explanation: text("explanation"),
  confidence: real("confidence"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiSummariesTable = pgTable("ai_summaries", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  summaryType: varchar("summary_type", { length: 100 }).notNull(),
  content: text("content").notNull(),
  sourceSummary: text("source_summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type AiRun = typeof aiRunsTable.$inferSelect;
export type AiSuggestion = typeof aiSuggestionsTable.$inferSelect;
export type AiProjectRelationship = typeof aiProjectRelationshipsTable.$inferSelect;
export type AiSummary = typeof aiSummariesTable.$inferSelect;
