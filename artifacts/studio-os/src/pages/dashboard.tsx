import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Plus, Search } from "lucide-react";
import { useListProjects, useListBrands, useListProjectTypes } from "@workspace/api-client-react";
import type { Project } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/projects/status-badge";
import { ProjectForm } from "@/components/projects/project-form";
import { STATUS_CONFIG, ACTIVE_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";

function formatDate(d: string | null | undefined) {
  if (!d) return null;
  try { return format(parseISO(d), "MMM d, yyyy"); } catch { return null; }
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex items-center gap-4 px-5 py-3.5 border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors cursor-pointer"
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
              {formatDate(project.dueDate)}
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

interface StatusGroupProps {
  status: string;
  projects: Project[];
  defaultOpen?: boolean;
}

function StatusGroup({ status, projects, defaultOpen = true }: StatusGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  const cfg = STATUS_CONFIG[status] ?? { label: status, dot: "bg-zinc-500" };

  return (
    <div className="border-b border-zinc-800/40 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2.5 px-5 py-3 hover:bg-zinc-800/20 transition-colors"
      >
        <span className="text-zinc-600 text-xs">{open ? "▾" : "▸"}</span>
        <span className={cn("w-2 h-2 rounded-full flex-shrink-0", cfg.dot)} />
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{cfg.label}</span>
        <span className="text-xs text-zinc-600 ml-1">{projects.length}</span>
      </button>
      {open && projects.map((p) => <ProjectRow key={p.id} project={p} />)}
    </div>
  );
}

interface DashboardProps {
  filterStatus?: string;
  onlyCompleted?: boolean;
  onlyArchived?: boolean;
}

export function Dashboard({ filterStatus, onlyCompleted, onlyArchived }: DashboardProps) {
  const [search, setSearch] = useState("");
  const [filterBrand, setFilterBrand] = useState("");
  const [filterType, setFilterType] = useState("");
  const [showForm, setShowForm] = useState(false);

  const { data: projectsData, isLoading } = useListProjects();
  const { data: brandsData } = useListBrands();
  const { data: typesData } = useListProjectTypes();

  const allProjects = projectsData?.data ?? [];

  const filtered = useMemo(() => {
    return allProjects.filter((p) => {
      if (onlyArchived) return p.status === "archived";
      if (onlyCompleted) return p.status === "completed";
      if (filterStatus) return p.status === filterStatus;

      if (p.status === "archived") return false;

      if (search) {
        const q = search.toLowerCase();
        const hay = [p.name, p.shortTitle, p.summary, p.currentFocus].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterBrand && p.brandId?.toString() !== filterBrand) return false;
      if (filterType && p.projectTypeId?.toString() !== filterType) return false;
      return true;
    });
  }, [allProjects, search, filterBrand, filterType, filterStatus, onlyCompleted, onlyArchived]);

  const grouped = useMemo(() => {
    if (filterStatus || onlyCompleted || onlyArchived) return null;
    const map: Record<string, Project[]> = {};
    filtered.forEach((p) => {
      (map[p.status] ??= []).push(p);
    });
    return map;
  }, [filtered, filterStatus, onlyCompleted, onlyArchived]);

  const pageTitle = onlyArchived
    ? "Archive"
    : onlyCompleted
    ? "Completed"
    : filterStatus
    ? (STATUS_CONFIG[filterStatus]?.label ?? filterStatus)
    : "All Projects";

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/60 flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-white">{pageTitle}</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {isLoading ? "Loading…" : `${filtered.length} project${filtered.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        {!onlyArchived && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-zinc-900 text-sm font-semibold rounded-lg hover:bg-zinc-100 transition-colors"
          >
            <Plus size={15} />
            New Project
          </button>
        )}
      </div>

      {!filterStatus && !onlyCompleted && !onlyArchived && (
        <div className="flex items-center gap-3 px-6 py-3 border-b border-zinc-800/40 flex-shrink-0 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="w-full bg-zinc-800/60 border border-zinc-700/50 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>
          <select
            value={filterBrand}
            onChange={(e) => setFilterBrand(e.target.value)}
            className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
          >
            <option value="">All Brands</option>
            {brandsData?.data.map((b) => (
              <option key={b.id} value={b.id.toString()}>{b.name}</option>
            ))}
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500"
          >
            <option value="">All Types</option>
            {typesData?.data.map((t) => (
              <option key={t.id} value={t.id.toString()}>{t.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-5 h-5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-zinc-600 gap-2">
            <span className="text-3xl">◈</span>
            <p className="text-sm">No projects found</p>
          </div>
        ) : grouped ? (
          ACTIVE_STATUSES.map((status) => {
            const projects = grouped[status];
            if (!projects?.length) return null;
            return (
              <StatusGroup
                key={status}
                status={status}
                projects={projects}
                defaultOpen={["in-progress", "review", "blocked", "shaping"].includes(status)}
              />
            );
          })
        ) : (
          filtered.map((p) => <ProjectRow key={p.id} project={p} />)
        )}
      </div>

      <ProjectForm open={showForm} onClose={() => setShowForm(false)} />
    </div>
  );
}
