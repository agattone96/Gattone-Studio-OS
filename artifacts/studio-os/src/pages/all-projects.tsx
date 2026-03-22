import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search, X } from "lucide-react";
import { useListProjects, useListBrands, useListProjectTypes } from "@workspace/api-client-react";
import type { Project } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/projects/status-badge";
import { ProjectForm } from "@/components/projects/project-form";
import { ALL_STATUSES, PRIORITY_ORDER } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";

function fmt(d: string | null | undefined) {
  if (!d) return null;
  try { return format(parseISO(d), "MMM d, yyyy"); } catch { return null; }
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex items-center gap-4 px-5 py-3 border-b border-zinc-800/40 hover:bg-zinc-800/30 transition-colors cursor-pointer"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-white truncate group-hover:text-zinc-100">
            {project.shortTitle || project.name}
          </span>
          {project.shortTitle && project.name !== project.shortTitle && (
            <span className="text-xs text-zinc-600 truncate hidden sm:block">{project.name}</span>
          )}
        </div>
        {project.currentFocus && (
          <p className="text-xs text-zinc-500 mt-0.5 truncate">{project.currentFocus}</p>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        {project.brand && (
          <span className="text-xs text-zinc-600 hidden md:block">{project.brand.name}</span>
        )}
        {project.projectType && (
          <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-500 hidden lg:block">
            {project.projectType.name}
          </span>
        )}
        <PriorityBadge priority={project.priority} />
        <StatusBadge status={project.status} />
        {project.dueDate && (
          <span className="text-xs text-zinc-600 hidden xl:block w-24 text-right">
            {fmt(project.dueDate)}
          </span>
        )}
        {project.completionPercentage != null && project.completionPercentage > 0 && (
          <div className="w-16 hidden xl:block">
            <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${project.completionPercentage}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

export function AllProjects() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterBrand, setFilterBrand] = useState<number | undefined>(undefined);
  const [filterType, setFilterType] = useState<number | undefined>(undefined);
  const [filterPriority, setFilterPriority] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const { data: projectsData, isLoading } = useListProjects({
    search: search || undefined,
    status: filterStatus || undefined,
    brandId: filterBrand,
    typeId: filterType,
    priority: filterPriority || undefined,
    includeArchived: includeArchived || undefined,
  });

  const { data: brandsData } = useListBrands();
  const { data: typesData } = useListProjectTypes();

  const projects: Project[] = projectsData?.data ?? [];

  const hasFilters = !!(search || filterStatus || filterBrand || filterType || filterPriority || includeArchived);

  function clearFilters() {
    setSearch("");
    setFilterStatus("");
    setFilterBrand(undefined);
    setFilterType(undefined);
    setFilterPriority("");
    setIncludeArchived(false);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/60 flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-white">All Projects</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {isLoading ? "Loading…" : `${projects.length} project${projects.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-zinc-900 text-sm font-semibold rounded-lg hover:bg-zinc-100 transition-colors"
        >
          <Plus size={15} />
          New Project
        </button>
      </div>

      <div className="flex items-center gap-2 px-5 py-3 border-b border-zinc-800/40 flex-shrink-0 flex-wrap">
        <div className="relative flex-1 min-w-40 max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="w-full bg-zinc-800/60 border border-zinc-700/50 rounded-lg pl-8 pr-3 py-1.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-2.5 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>

        <select
          value={filterBrand?.toString() ?? ""}
          onChange={(e) => setFilterBrand(e.target.value ? parseInt(e.target.value) : undefined)}
          className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-2.5 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
        >
          <option value="">All Brands</option>
          {brandsData?.data.map((b) => (
            <option key={b.id} value={b.id.toString()}>{b.name}</option>
          ))}
        </select>

        <select
          value={filterType?.toString() ?? ""}
          onChange={(e) => setFilterType(e.target.value ? parseInt(e.target.value) : undefined)}
          className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-2.5 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
        >
          <option value="">All Types</option>
          {typesData?.data.map((t) => (
            <option key={t.id} value={t.id.toString()}>{t.name}</option>
          ))}
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-2.5 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
        >
          <option value="">All Priorities</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 text-xs text-zinc-500 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="accent-emerald-500"
          />
          Archived
        </label>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            <X size={12} /> Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-5 h-5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-zinc-600 gap-2">
            <span className="text-3xl">◈</span>
            <p className="text-sm">No projects match your filters</p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs text-zinc-500 hover:text-zinc-300 underline">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          projects.map((p) => <ProjectRow key={p.id} project={p} />)
        )}
      </div>

      <ProjectForm open={showForm} onClose={() => setShowForm(false)} />
    </div>
  );
}
