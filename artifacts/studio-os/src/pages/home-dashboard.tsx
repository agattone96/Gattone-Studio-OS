import { useState } from "react";
import { Link } from "wouter";
import { Plus, AlertCircle, Clock, Zap, TrendingUp, CheckCircle2 } from "lucide-react";
import { useListProjects } from "@workspace/api-client-react";
import type { Project } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/projects/status-badge";
import { ProjectForm } from "@/components/projects/project-form";
import { cn } from "@/lib/utils";
import { format, parseISO, isAfter, isBefore, addDays } from "date-fns";

function fmt(d: string | null | undefined) {
  if (!d) return null;
  try { return format(parseISO(d), "MMM d"); } catch { return null; }
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group block px-4 py-3 hover:bg-zinc-800/40 rounded-lg transition-colors border border-transparent hover:border-zinc-700/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate group-hover:text-zinc-100">
            {project.shortTitle || project.name}
          </p>
          {project.currentFocus && (
            <p className="text-xs text-zinc-500 mt-0.5 truncate">{project.currentFocus}</p>
          )}
          {project.nextStep && (
            <p className="text-xs text-zinc-600 mt-0.5 truncate">→ {project.nextStep}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <PriorityBadge priority={project.priority} />
          <StatusBadge status={project.status} />
        </div>
      </div>
    </Link>
  );
}

interface PanelProps {
  title: string;
  icon: React.ReactNode;
  projects: Project[];
  emptyMessage: string;
  accent?: string;
}

function Panel({ title, icon, projects, emptyMessage, accent = "text-zinc-500" }: PanelProps) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-800/40">
        <span className={cn("flex-shrink-0", accent)}>{icon}</span>
        <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">{title}</span>
        <span className="text-xs text-zinc-600 ml-auto">{projects.length}</span>
      </div>
      <div className="divide-y divide-zinc-800/30">
        {projects.length === 0 ? (
          <p className="px-4 py-6 text-xs text-zinc-600 text-center">{emptyMessage}</p>
        ) : (
          projects.slice(0, 8).map((p) => <ProjectCard key={p.id} project={p} />)
        )}
      </div>
    </div>
  );
}

export function HomeDashboard() {
  const [showForm, setShowForm] = useState(false);

  const { data: allData, isLoading } = useListProjects();
  const { data: blockedData } = useListProjects({ status: "blocked" });
  const { data: criticalData } = useListProjects({ priority: "critical" });

  const all = allData?.data ?? [];
  const blocked = blockedData?.data ?? [];

  const now = new Date();
  const soon = addDays(now, 14);

  const activePriority = criticalData?.data.filter((p) => p.status !== "archived" && p.status !== "completed") ?? [];

  const recentlyUpdated = [...all]
    .filter((p) => p.status !== "archived")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8);

  const upcomingDeadlines = all
    .filter((p) => p.dueDate && p.status !== "archived" && p.status !== "completed")
    .filter((p) => {
      const d = parseISO(p.dueDate!);
      return isAfter(d, now) && isBefore(d, soon);
    })
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());

  const recentlyCompleted = [...all]
    .filter((p) => p.status === "completed")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8);

  const activeCount = all.filter((p) => !["archived", "completed", "idea", "planned"].includes(p.status)).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-800/60 flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-white">Dashboard</h1>
          <p className="text-xs text-zinc-500 mt-0.5">{activeCount} active project{activeCount !== 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-zinc-900 text-sm font-semibold rounded-lg hover:bg-zinc-100 transition-colors"
        >
          <Plus size={15} />
          New Project
        </button>
      </div>

      <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Critical Priority"
          icon={<Zap size={14} />}
          projects={activePriority}
          emptyMessage="No critical priority projects"
          accent="text-red-400"
        />
        <Panel
          title="Blocked"
          icon={<AlertCircle size={14} />}
          projects={blocked.filter((p) => p.status !== "archived")}
          emptyMessage="Nothing blocked — good"
          accent="text-red-400"
        />
        <Panel
          title="Recently Updated"
          icon={<TrendingUp size={14} />}
          projects={recentlyUpdated}
          emptyMessage="No recent activity"
          accent="text-emerald-400"
        />
        <Panel
          title={`Upcoming Deadlines (next 14 days)`}
          icon={<Clock size={14} />}
          projects={upcomingDeadlines}
          emptyMessage="No deadlines in the next 14 days"
          accent="text-amber-400"
        />
        <Panel
          title="Recently Completed"
          icon={<CheckCircle2 size={14} />}
          projects={recentlyCompleted}
          emptyMessage="No completed projects yet"
          accent="text-green-400"
        />
      </div>

      <ProjectForm open={showForm} onClose={() => setShowForm(false)} />
    </div>
  );
}
