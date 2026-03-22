import { db, brandsTable, projectTypesTable, projectsTable, tagsTable, notesTable, statusHistoryTable, projectTagsTable, aiProjectRelationshipsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Brands
  const brands = await db
    .insert(brandsTable)
    .values([
      { name: "Gattone Studios", slug: "gattone-studios", description: "Main studio brand", isBuiltin: true },
      { name: "Internal", slug: "internal", description: "Internal tools and infrastructure", isBuiltin: true },
      { name: "Client Work", slug: "client-work", description: "Client-facing projects", isBuiltin: false },
      { name: "Creative Lab", slug: "creative-lab", description: "Experimental creative projects", isBuiltin: false },
      { name: "Education", slug: "education", description: "Educational content and courses", isBuiltin: false },
      { name: "Marketing", slug: "marketing", description: "Marketing and growth initiatives", isBuiltin: false },
      { name: "R&D", slug: "rnd", description: "Research and development", isBuiltin: false },
    ])
    .onConflictDoNothing()
    .returning();

  console.log(`Inserted ${brands.length} brands`);

  // Project Types
  const types = await db
    .insert(projectTypesTable)
    .values([
      { name: "Brand Identity", slug: "brand-identity", description: "Visual identity, logo, brand systems" },
      { name: "Web Design", slug: "web-design", description: "Website and web app design" },
      { name: "Motion Design", slug: "motion-design", description: "Animation, motion graphics, video" },
      { name: "Product Design", slug: "product-design", description: "UI/UX product design" },
      { name: "Print & Editorial", slug: "print-editorial", description: "Print design, editorial, publishing" },
      { name: "Photography", slug: "photography", description: "Photography and photo editing" },
      { name: "Illustration", slug: "illustration", description: "Custom illustration and artwork" },
      { name: "Strategy", slug: "strategy", description: "Strategy, research, consulting" },
      { name: "Development", slug: "development", description: "Software development projects" },
    ])
    .onConflictDoNothing()
    .returning();

  console.log(`Inserted ${types.length} project types`);

  // Tags
  const tags = await db
    .insert(tagsTable)
    .values([
      { name: "Featured", slug: "featured" },
      { name: "Urgent", slug: "urgent" },
      { name: "Revenue", slug: "revenue" },
      { name: "Research", slug: "research" },
      { name: "Recurring", slug: "recurring" },
    ])
    .onConflictDoNothing()
    .returning();

  console.log(`Inserted ${tags.length} tags`);

  // Find brand and type IDs
  const allBrands = await db.select().from(brandsTable);
  const allTypes = await db.select().from(projectTypesTable);

  const brandBySlug = Object.fromEntries(allBrands.map((b) => [b.slug, b]));
  const typeBySlug = Object.fromEntries(allTypes.map((t) => [t.slug, t]));

  // Projects
  const projects = await db
    .insert(projectsTable)
    .values([
      {
        name: "Studio OS",
        shortTitle: "Studio OS",
        summary: "Internal operating system for managing all Gattone Studios projects, clients, and workflows.",
        status: "in-progress",
        priority: "critical",
        brandId: brandBySlug["internal"]?.id,
        projectTypeId: typeBySlug["development"]?.id,
        currentFocus: "Building Phase 1 — auth, DB schema, and API layer",
        nextStep: "Complete Phase 2 frontend with full project management UI",
        whyItMatters: "This is the backbone of all studio operations. Without it, we operate in chaos.",
        completionPercentage: 25,
      },
      {
        name: "Gattone Studios Brand Refresh",
        shortTitle: "Brand Refresh",
        summary: "Complete overhaul of the Gattone Studios visual identity for 2026.",
        status: "shaping",
        priority: "high",
        brandId: brandBySlug["gattone-studios"]?.id,
        projectTypeId: typeBySlug["brand-identity"]?.id,
        currentFocus: "Defining new brand direction and visual language",
        nextStep: "Mood board review with creative director",
        completionPercentage: 10,
      },
      {
        name: "Portfolio Website Redesign",
        shortTitle: "Portfolio Redesign",
        summary: "Redesign and rebuild the main studio portfolio website to showcase 2025-2026 work.",
        status: "planned",
        priority: "high",
        brandId: brandBySlug["gattone-studios"]?.id,
        projectTypeId: typeBySlug["web-design"]?.id,
        nextStep: "Create site map and wireframes",
        completionPercentage: 5,
      },
      {
        name: "Creative Lab — Motion System",
        shortTitle: "Motion System",
        summary: "Develop a reusable motion design system and library of animations for studio use.",
        status: "idea",
        priority: "medium",
        brandId: brandBySlug["creative-lab"]?.id,
        projectTypeId: typeBySlug["motion-design"]?.id,
        nextStep: "Research existing motion systems and define scope",
        completionPercentage: 0,
      },
      {
        name: "Brand Strategy — Client Alpha",
        shortTitle: "Client Alpha Brand",
        summary: "Full brand strategy and identity design for a key client in the tech sector.",
        status: "in-review",
        priority: "critical",
        brandId: brandBySlug["client-work"]?.id,
        projectTypeId: typeBySlug["brand-identity"]?.id,
        currentFocus: "Final presentation deck preparation",
        reviewState: "Awaiting client feedback on logo concepts",
        completionPercentage: 80,
      },
      {
        name: "Studio Marketing Strategy Q1 2026",
        shortTitle: "Q1 Marketing",
        summary: "Marketing and growth strategy for Q1 2026 including social media, email, and content calendar.",
        status: "completed",
        priority: "medium",
        brandId: brandBySlug["marketing"]?.id,
        projectTypeId: typeBySlug["strategy"]?.id,
        finalOutcome: "Delivered comprehensive marketing strategy with 90-day content calendar",
        lessonsLearned: "Need to start social planning 2 weeks earlier next quarter",
        completionPercentage: 100,
      },
      {
        name: "AI Workflow Research",
        shortTitle: "AI Research",
        summary: "Research how AI tools can be integrated into the studio's creative and operational workflows.",
        status: "waiting",
        priority: "low",
        brandId: brandBySlug["rnd"]?.id,
        projectTypeId: typeBySlug["strategy"]?.id,
        risksBlockers: "Waiting on final tool evaluations from team",
        completionPercentage: 40,
      },
    ])
    .onConflictDoNothing()
    .returning();

  console.log(`Inserted ${projects.length} projects`);

  // Add notes to first project (Studio OS)
  const studioOsProject = projects.find((p) => p.name === "Studio OS");
  if (studioOsProject) {
    await db.insert(notesTable).values([
      {
        projectId: studioOsProject.id,
        noteType: "general",
        title: "Architecture decisions",
        body: "Using Drizzle ORM with PostgreSQL. React+Vite frontend. Express API server. Replit Auth for authentication. RBAC with Admin/Viewer roles.",
      },
      {
        projectId: studioOsProject.id,
        noteType: "general",
        title: "Phase plan",
        body: "Phase 1: Auth + DB schema + API. Phase 2: Full UI (dashboard, project detail, kanban). Phase 3: AI features (summaries, suggestions, relationships).",
      },
    ]).onConflictDoNothing();

    await db.insert(statusHistoryTable).values([
      { projectId: studioOsProject.id, oldStatus: null, newStatus: "idea" },
      { projectId: studioOsProject.id, oldStatus: "idea", newStatus: "planned" },
      { projectId: studioOsProject.id, oldStatus: "planned", newStatus: "in-progress" },
    ]);
  }

  // Add project-tag relationships
  const allTags = await db.select().from(tagsTable);
  const tagBySlug = Object.fromEntries(allTags.map((t) => [t.slug, t]));

  const studioOsId = projects.find((p) => p.name === "Studio OS")?.id;
  const brandRefreshId = projects.find((p) => p.name === "Gattone Studios Brand Refresh")?.id;
  const clientAlphaId = projects.find((p) => p.name === "Brand Strategy — Client Alpha")?.id;

  const projectTagRecords = [
    studioOsId && tagBySlug["featured"] ? { projectId: studioOsId, tagId: tagBySlug["featured"]!.id } : null,
    studioOsId && tagBySlug["recurring"] ? { projectId: studioOsId, tagId: tagBySlug["recurring"]!.id } : null,
    clientAlphaId && tagBySlug["urgent"] ? { projectId: clientAlphaId, tagId: tagBySlug["urgent"]!.id } : null,
    clientAlphaId && tagBySlug["revenue"] ? { projectId: clientAlphaId, tagId: tagBySlug["revenue"]!.id } : null,
    brandRefreshId && tagBySlug["featured"] ? { projectId: brandRefreshId, tagId: tagBySlug["featured"]!.id } : null,
  ].filter(Boolean) as { projectId: number; tagId: number }[];

  if (projectTagRecords.length > 0) {
    await db.insert(projectTagsTable).values(projectTagRecords).onConflictDoNothing();
    console.log(`Inserted ${projectTagRecords.length} project-tag relationships`);
  }

  // Add AI project relationships (cross-project relationships)
  if (studioOsId && brandRefreshId) {
    await db.insert(aiProjectRelationshipsTable).values({
      sourceProjectId: studioOsId,
      relatedProjectId: brandRefreshId,
      relationshipType: "related",
      confidence: 0.85,
      explanation: "Studio OS manages Gattone Studios projects including the brand refresh. Strong operational dependency.",
    }).onConflictDoNothing();
    console.log("Inserted AI project relationship");
  }

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
