export const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  idea:          { label: "Idea",        color: "bg-purple-900/40 text-purple-300 border-purple-700/40",   dot: "bg-purple-400" },
  shaping:       { label: "Shaping",     color: "bg-cyan-900/40 text-cyan-300 border-cyan-700/40",         dot: "bg-cyan-400" },
  planned:       { label: "Planned",     color: "bg-blue-900/40 text-blue-300 border-blue-700/40",          dot: "bg-blue-400" },
  starting:      { label: "Starting",    color: "bg-sky-900/40 text-sky-300 border-sky-700/40",             dot: "bg-sky-400" },
  "in-progress": { label: "In Progress", color: "bg-amber-900/40 text-amber-300 border-amber-700/40",       dot: "bg-amber-400" },
  waiting:       { label: "Waiting",     color: "bg-zinc-800 text-zinc-400 border-zinc-700",                dot: "bg-zinc-500" },
  blocked:       { label: "Blocked",     color: "bg-red-900/40 text-red-300 border-red-700/40",             dot: "bg-red-400" },
  "on-hold":     { label: "On Hold",     color: "bg-orange-900/40 text-orange-300 border-orange-700/40",    dot: "bg-orange-400" },
  review:        { label: "Review",      color: "bg-orange-900/40 text-orange-300 border-orange-700/40",    dot: "bg-orange-400" },
  "in-review":   { label: "In Review",   color: "bg-violet-900/40 text-violet-300 border-violet-700/40",    dot: "bg-violet-400" },
  launching:     { label: "Launching",   color: "bg-emerald-900/40 text-emerald-300 border-emerald-700/40", dot: "bg-emerald-400" },
  completed:     { label: "Completed",   color: "bg-green-900/40 text-green-300 border-green-700/40",       dot: "bg-green-400" },
  archived:      { label: "Archived",    color: "bg-zinc-900 text-zinc-500 border-zinc-800",                dot: "bg-zinc-600" },
};

export const PRIORITY_ORDER = ["critical", "high", "medium", "low"] as const;

export const PRIORITY_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  critical: { label: "Critical", color: "text-red-400",    dot: "bg-red-400" },
  high:     { label: "High",     color: "text-orange-400", dot: "bg-orange-400" },
  medium:   { label: "Medium",   color: "text-amber-400",  dot: "bg-amber-400" },
  low:      { label: "Low",      color: "text-zinc-500",   dot: "bg-zinc-600" },
};

export const ACTIVE_STATUSES = [
  "idea", "shaping", "planned", "starting", "in-progress", "waiting", "blocked", "on-hold", "review", "in-review", "launching",
];

export const ALL_STATUSES = [...ACTIVE_STATUSES, "completed", "archived"];

export const TASK_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  todo:          { label: "To Do",       color: "text-zinc-400" },
  "in-progress": { label: "In Progress", color: "text-amber-400" },
  done:          { label: "Done",        color: "text-emerald-400" },
  completed:     { label: "Done",        color: "text-emerald-400" },
  cancelled:     { label: "Cancelled",   color: "text-zinc-600 line-through" },
};

export const MILESTONE_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:     { label: "Pending",     color: "text-zinc-400" },
  in_progress: { label: "In Progress", color: "text-amber-400" },
  completed:   { label: "Done",        color: "text-emerald-400" },
  cancelled:   { label: "Cancelled",   color: "text-zinc-600" },
};
