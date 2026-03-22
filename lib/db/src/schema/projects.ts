import { integer, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { brandsTable } from "./brands";
import { projectTypesTable } from "./project_types";
import { usersTable } from "./auth";

export const STATUS_VALUES = [
  "idea",
  "planned",
  "shaping",
  "in-progress",
  "review",
  "waiting",
  "blocked",
  "in-review",
  "launching",
  "completed",
  "archived",
] as const;
export type ProjectStatus = (typeof STATUS_VALUES)[number];

export const PRIORITY_VALUES = ["critical", "high", "medium", "low"] as const;
export type ProjectPriority = (typeof PRIORITY_VALUES)[number];

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }).unique(),
  name: varchar("name", { length: 500 }).notNull(),
  shortTitle: varchar("short_title", { length: 255 }),
  summary: text("summary"),
  longDescription: text("long_description"),
  purpose: text("purpose"),
  desiredOutcome: text("desired_outcome"),
  projectTypeId: integer("project_type_id").references(() => projectTypesTable.id),
  brandId: integer("brand_id").references(() => brandsTable.id),
  parentProjectId: integer("parent_project_id"),
  ownerUserId: varchar("owner_user_id").references(() => usersTable.id),
  priority: varchar("priority", { length: 50 }).notNull().default("medium"),
  status: varchar("status", { length: 50 }).notNull().default("idea"),
  currentPhase: varchar("current_phase", { length: 255 }),
  currentFocus: text("current_focus"),
  whyItMatters: text("why_it_matters"),
  risksBlockers: text("risks_blockers"),
  dependencies: text("dependencies"),
  nextStep: text("next_step"),
  currentBottleneck: text("current_bottleneck"),
  reviewState: varchar("review_state", { length: 100 }),
  dueDate: timestamp("due_date", { withTimezone: true }),
  targetLaunchDate: timestamp("target_launch_date", { withTimezone: true }),
  effortLevel: varchar("effort_level", { length: 100 }),
  completionPercentage: integer("completion_percentage").default(0),
  visualDirection: text("visual_direction"),
  referencesText: text("references_text"),
  workflowPipelineNotes: text("workflow_pipeline_notes"),
  technicalNotes: text("technical_notes"),
  structureNotes: text("structure_notes"),
  strategyNotes: text("strategy_notes"),
  finalOutcome: text("final_outcome"),
  lessonsLearned: text("lessons_learned"),
  reusableParts: text("reusable_parts"),
  archiveNotes: text("archive_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type Project = typeof projectsTable.$inferSelect;
export type InsertProject = typeof insertProjectSchema._type;
