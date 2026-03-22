import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowLeft, Edit2, Archive, RotateCcw, Plus, Trash2, Check,
  Circle, ExternalLink, Flag,
} from "lucide-react";
import {
  useGetProject,
  useListTasks, useCreateTask, useUpdateTask, useDeleteTask,
  useListMilestones, useCreateMilestone, useUpdateMilestone, useDeleteMilestone,
  useListNotes, useCreateNote, useDeleteNote,
  useListLinks, useCreateLink, useDeleteLink,
  useArchiveProject, useRestoreProject,
  useListActivityLog,
} from "@workspace/api-client-react";
import type { Task, Milestone, Note, Link as ApiLink } from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/projects/status-badge";
import { ProjectForm } from "@/components/projects/project-form";
import { TASK_STATUS_CONFIG, MILESTONE_STATUS_CONFIG } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useAuth } from "@workspace/replit-auth-web";

function fmt(d: string | null | undefined) {
  if (!d) return null;
  try { return format(parseISO(d), "MMM d, yyyy"); } catch { return null; }
}

function TaskItem({ task, projectId }: { task: Task; projectId: number }) {
  const qc = useQueryClient();
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const done = task.status === "done";

  const toggle = async () => {
    await update.mutateAsync({ id: task.id, projectId, data: { status: done ? "todo" : "done" } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] });
  };

  const del = async () => {
    await remove.mutateAsync({ id: task.id, projectId });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/tasks`] });
  };

  return (
    <div className="group flex items-center gap-3 py-2.5 px-4 hover:bg-zinc-800/30 rounded-lg transition-colors">
      <button onClick={toggle} className="flex-shrink-0 text-zinc-600 hover:text-emerald-400 transition-colors">
        {done ? <Check size={16} className="text-emerald-400" /> : <Circle size={16} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm", done ? "line-through text-zinc-600" : "text-zinc-200")}>{task.title}</p>
        {task.description && <p className="text-xs text-zinc-600 truncate mt-0.5">{task.description}</p>}
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className={cn("text-xs", TASK_STATUS_CONFIG[task.status]?.color ?? "text-zinc-500")}>
          {TASK_STATUS_CONFIG[task.status]?.label ?? task.status}
        </span>
        <button onClick={del} className="text-zinc-700 hover:text-red-400 transition-colors">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function MilestoneItem({ milestone, projectId }: { milestone: Milestone; projectId: number }) {
  const qc = useQueryClient();
  const update = useUpdateMilestone();
  const remove = useDeleteMilestone();
  const done = milestone.status === "completed";

  const toggle = async () => {
    await update.mutateAsync({ id: milestone.id, projectId, data: { status: done ? "pending" : "completed" } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/milestones`] });
  };

  const del = async () => {
    await remove.mutateAsync({ id: milestone.id, projectId });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/milestones`] });
  };

  return (
    <div className="group flex items-start gap-3 py-2.5 px-4 hover:bg-zinc-800/30 rounded-lg transition-colors">
      <button onClick={toggle} className="flex-shrink-0 mt-0.5 text-zinc-600 hover:text-emerald-400 transition-colors">
        {done ? <Check size={16} className="text-emerald-400" /> : <Flag size={16} className="text-zinc-600" />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm", done ? "line-through text-zinc-600" : "text-zinc-200")}>{milestone.title}</p>
        {milestone.description && <p className="text-xs text-zinc-600 mt-0.5">{milestone.description}</p>}
        {milestone.targetDate && <p className="text-xs text-zinc-600 mt-0.5">{fmt(milestone.targetDate)}</p>}
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className={cn("text-xs", MILESTONE_STATUS_CONFIG[milestone.status]?.color ?? "text-zinc-500")}>
          {MILESTONE_STATUS_CONFIG[milestone.status]?.label ?? milestone.status}
        </span>
        <button onClick={del} className="text-zinc-700 hover:text-red-400 transition-colors">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function NoteItem({ note, projectId }: { note: Note; projectId: number }) {
  const qc = useQueryClient();
  const remove = useDeleteNote();

  const del = async () => {
    await remove.mutateAsync({ id: note.id, projectId });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/notes`] });
  };

  return (
    <div className="group bg-zinc-800/40 rounded-lg px-4 py-3 border border-zinc-700/30">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          {note.title && <p className="text-sm font-medium text-white mb-1">{note.title}</p>}
          <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">{note.body}</p>
          <p className="text-xs text-zinc-600 mt-2">{fmt(note.createdAt)} · {note.noteType}</p>
        </div>
        <button
          onClick={del}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-700 hover:text-red-400 flex-shrink-0 mt-0.5"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function LinkItem({ link, projectId }: { link: ApiLink; projectId: number }) {
  const qc = useQueryClient();
  const remove = useDeleteLink();

  const del = async () => {
    await remove.mutateAsync({ id: link.id, projectId });
    qc.invalidateQueries({ queryKey: [`/api/projects/${projectId}/links`] });
  };

  return (
    <div className="group flex items-center gap-3 py-2.5 px-4 hover:bg-zinc-800/30 rounded-lg transition-colors">
      <ExternalLink size={14} className="text-zinc-600 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <a href={link.url} target="_blank" rel="noreferrer" className="text-sm text-blue-400 hover:text-blue-300 truncate block">
          {link.label || link.url}
        </a>
      </div>
      {link.linkType && <span className="text-xs text-zinc-600 flex-shrink-0">{link.linkType}</span>}
      <button
        onClick={del}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-700 hover:text-red-400 flex-shrink-0"
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

type Tab = "overview" | "tasks" | "milestones" | "notes" | "links";

export function ProjectDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const qc = useQueryClient();

  const [tab, setTab] = useState<Tab>("overview");
  const [showEdit, setShowEdit] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [newMilestone, setNewMilestone] = useState("");
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteBody, setNewNoteBody] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkTitle, setNewLinkTitle] = useState("");

  const { data: projectData, isLoading } = useGetProject(id);
  const { data: tasksData } = useListTasks(id);
  const { data: milestonesData } = useListMilestones(id);
  const { data: notesData } = useListNotes(id);
  const { data: linksData } = useListLinks(id);
  const { data: logsData } = useListActivityLog(id);

  const createTask = useCreateTask();
  const createMilestone = useCreateMilestone();
  const createNote = useCreateNote();
  const createLink = useCreateLink();
  const archiveProject = useArchiveProject();
  const restoreProject = useRestoreProject();

  const project = projectData?.data;
  const tasks = tasksData?.data ?? [];
  const milestones = milestonesData?.data ?? [];
  const notes = notesData?.data ?? [];
  const links = linksData?.data ?? [];
  const doneTasks = tasks.filter((t) => t.status === "done").length;

  const addTask = async () => {
    if (!newTask.trim()) return;
    await createTask.mutateAsync({ projectId: id, data: { title: newTask.trim() } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${id}/tasks`] });
    setNewTask("");
  };

  const addMilestone = async () => {
    if (!newMilestone.trim()) return;
    await createMilestone.mutateAsync({ projectId: id, data: { title: newMilestone.trim() } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${id}/milestones`] });
    setNewMilestone("");
  };

  const addNote = async () => {
    if (!newNoteBody.trim()) return;
    await createNote.mutateAsync({ projectId: id, data: { body: newNoteBody.trim(), title: newNoteTitle || null } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${id}/notes`] });
    setNewNoteTitle("");
    setNewNoteBody("");
  };

  const addLink = async () => {
    if (!newLinkUrl.trim()) return;
    await createLink.mutateAsync({ projectId: id, data: { url: newLinkUrl.trim(), label: newLinkTitle || newLinkUrl.trim() } });
    qc.invalidateQueries({ queryKey: [`/api/projects/${id}/links`] });
    setNewLinkUrl("");
    setNewLinkTitle("");
  };

  const handleArchive = async () => {
    if (!confirm("Archive this project?")) return;
    await archiveProject.mutateAsync({ id, data: {} });
    qc.invalidateQueries({ queryKey: ["/api/projects"] });
    navigate("/");
  };

  const handleRestore = async () => {
    await restoreProject.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: ["/api/projects"] });
    qc.invalidateQueries({ queryKey: [`/api/projects/${id}`] });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-600 gap-2">
        <p className="text-sm">Project not found.</p>
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Back</Link>
      </div>
    );
  }

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "tasks", label: "Tasks", count: tasks.length },
    { key: "milestones", label: "Milestones", count: milestones.length },
    { key: "notes", label: "Notes", count: notes.length },
    { key: "links", label: "Links", count: links.length },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 border-b border-zinc-800/60">
        <div className="flex items-center gap-3 px-6 py-4">
          <Link href="/" className="text-zinc-600 hover:text-zinc-300 transition-colors flex-shrink-0"><ArrowLeft size={16} /></Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold text-white">{project.name}</h1>
              <StatusBadge status={project.status} />
              <PriorityBadge priority={project.priority} />
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-zinc-600 flex-wrap">
              {project.brand && <span>{project.brand.name}</span>}
              {project.projectType && <span>{project.projectType.name}</span>}
              {project.dueDate && <span>Due {fmt(project.dueDate)}</span>}
            </div>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => setShowEdit(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-400 border border-zinc-700 rounded-lg hover:border-zinc-500 hover:text-zinc-200 transition-colors"
              >
                <Edit2 size={12} /> Edit
              </button>
              {project.status === "archived" ? (
                <button
                  onClick={handleRestore}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-emerald-400 border border-emerald-800 rounded-lg hover:border-emerald-600 transition-colors"
                >
                  <RotateCcw size={12} /> Restore
                </button>
              ) : (
                <button
                  onClick={handleArchive}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-500 border border-zinc-800 rounded-lg hover:border-zinc-600 hover:text-zinc-400 transition-colors"
                >
                  <Archive size={12} /> Archive
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 px-6 border-t border-zinc-800/40">
          {TABS.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
                tab === key
                  ? "border-white text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              )}
            >
              {label}
              {count != null && count > 0 && (
                <span className="ml-1.5 text-xs text-zinc-600">{count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {tab === "overview" && (
          <div className="max-w-2xl space-y-5">
            {project.completionPercentage != null && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Completion</span>
                  <span className="text-zinc-300 font-medium">{project.completionPercentage}%</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${project.completionPercentage}%` }}
                  />
                </div>
              </div>
            )}

            {tasks.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Tasks</span>
                  <span className="text-zinc-300 font-medium">{doneTasks}/{tasks.length} done</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{ width: `${tasks.length ? (doneTasks / tasks.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { label: "Summary", value: project.summary },
                { label: "Purpose", value: project.purpose },
                { label: "Desired Outcome", value: project.desiredOutcome },
                { label: "Current Focus", value: project.currentFocus },
                { label: "Next Step", value: project.nextStep },
                { label: "Why It Matters", value: project.whyItMatters },
                { label: "Risks & Blockers", value: project.risksBlockers },
                { label: "Current Bottleneck", value: project.currentBottleneck },
                { label: "Dependencies", value: project.dependencies },
                { label: "Technical Notes", value: project.technicalNotes },
                { label: "Strategy Notes", value: project.strategyNotes },
                { label: "Structure Notes", value: project.structureNotes },
                { label: "Visual Direction", value: project.visualDirection },
                { label: "Final Outcome", value: project.finalOutcome },
                { label: "Lessons Learned", value: project.lessonsLearned },
                { label: "Reusable Parts", value: project.reusableParts },
              ].filter((f) => f.value).map(({ label, value }) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">{label}</p>
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{value}</p>
                </div>
              ))}
            </div>

            {logsData?.data && logsData.data.length > 0 && (
              <div className="pt-4 border-t border-zinc-800/40 space-y-2">
                <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Activity</p>
                <div className="space-y-1.5">
                  {logsData.data.slice(0, 10).map((log) => (
                    <div key={log.id} className="flex items-center gap-2 text-xs text-zinc-600">
                      <span className="w-1 h-1 rounded-full bg-zinc-700 flex-shrink-0" />
                      <span className="flex-1">{log.summary ?? log.actionType}</span>
                      <span className="flex-shrink-0">{fmt(log.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "tasks" && (
          <div className="max-w-2xl space-y-3">
            {isAdmin && (
              <div className="flex items-center gap-2">
                <input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTask()}
                  placeholder="Add a task… press Enter"
                  className="flex-1 bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
                <button
                  onClick={addTask}
                  className="p-2 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 hover:border-zinc-500 transition-colors"
                >
                  <Plus size={15} />
                </button>
              </div>
            )}
            {tasks.length === 0 ? (
              <p className="text-sm text-zinc-600 text-center py-8">No tasks yet</p>
            ) : (
              <div className="space-y-0.5">
                {tasks.map((t) => <TaskItem key={t.id} task={t} projectId={id} />)}
              </div>
            )}
          </div>
        )}

        {tab === "milestones" && (
          <div className="max-w-2xl space-y-3">
            {isAdmin && (
              <div className="flex items-center gap-2">
                <input
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addMilestone()}
                  placeholder="Add a milestone… press Enter"
                  className="flex-1 bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
                <button
                  onClick={addMilestone}
                  className="p-2 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 hover:border-zinc-500 transition-colors"
                >
                  <Plus size={15} />
                </button>
              </div>
            )}
            {milestones.length === 0 ? (
              <p className="text-sm text-zinc-600 text-center py-8">No milestones yet</p>
            ) : (
              <div className="space-y-0.5">
                {milestones.map((m) => <MilestoneItem key={m.id} milestone={m} projectId={id} />)}
              </div>
            )}
          </div>
        )}

        {tab === "notes" && (
          <div className="max-w-2xl space-y-4">
            {isAdmin && (
              <div className="bg-zinc-800/40 rounded-lg p-4 border border-zinc-700/30 space-y-2">
                <input
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="w-full bg-transparent text-sm font-medium text-white placeholder:text-zinc-600 focus:outline-none"
                />
                <textarea
                  value={newNoteBody}
                  onChange={(e) => setNewNoteBody(e.target.value)}
                  placeholder="Write a note…"
                  rows={3}
                  className="w-full bg-transparent text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none resize-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={addNote}
                    disabled={!newNoteBody.trim()}
                    className="px-3 py-1.5 bg-zinc-700 text-zinc-200 text-xs rounded-lg hover:bg-zinc-600 disabled:opacity-40 transition-colors"
                  >
                    Add Note
                  </button>
                </div>
              </div>
            )}
            {notes.length === 0 ? (
              <p className="text-sm text-zinc-600 text-center py-8">No notes yet</p>
            ) : (
              <div className="space-y-3">
                {notes.map((n) => <NoteItem key={n.id} note={n} projectId={id} />)}
              </div>
            )}
          </div>
        )}

        {tab === "links" && (
          <div className="max-w-2xl space-y-3">
            {isAdmin && (
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  value={newLinkTitle}
                  onChange={(e) => setNewLinkTitle(e.target.value)}
                  placeholder="Label (optional)"
                  className="w-36 bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
                <input
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addLink()}
                  placeholder="https://…"
                  className="flex-1 min-w-48 bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
                <button
                  onClick={addLink}
                  className="p-2 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 hover:border-zinc-500 transition-colors"
                >
                  <Plus size={15} />
                </button>
              </div>
            )}
            {links.length === 0 ? (
              <p className="text-sm text-zinc-600 text-center py-8">No links yet</p>
            ) : (
              <div className="space-y-0.5">
                {links.map((l) => <LinkItem key={l.id} link={l} projectId={id} />)}
              </div>
            )}
          </div>
        )}
      </div>

      {showEdit && (
        <ProjectForm
          open={showEdit}
          onClose={() => {
            setShowEdit(false);
            qc.invalidateQueries({ queryKey: [`/api/projects/${id}`] });
            qc.invalidateQueries({ queryKey: ["/api/projects"] });
          }}
          project={project}
        />
      )}
    </div>
  );
}
