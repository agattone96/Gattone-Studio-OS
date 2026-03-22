import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  FolderOpen,
  Archive,
  Settings,
  CheckSquare,
} from "lucide-react";
import { STATUS_CONFIG, ACTIVE_STATUSES } from "@/lib/constants";

const NAV_ITEMS = [
  { href: "/", label: "All Projects", icon: LayoutGrid },
  { href: "/active", label: "Active", icon: FolderOpen },
  { href: "/completed", label: "Completed", icon: CheckSquare },
  { href: "/archive", label: "Archive", icon: Archive },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-56 flex-shrink-0 bg-zinc-950 border-r border-zinc-800/60 flex flex-col h-full">
      <div className="px-4 py-5 border-b border-zinc-800/60">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">G</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-500 truncate">Gattone Studios</p>
            <p className="text-sm font-semibold text-white leading-tight truncate">Studio OS</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                active
                  ? "bg-zinc-800 text-white font-medium"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              )}
            >
              <Icon size={15} />
              {label}
            </Link>
          );
        })}

        <div className="pt-4 pb-1 px-3">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-600">By Status</p>
        </div>
        {ACTIVE_STATUSES.map((status) => {
          const cfg = STATUS_CONFIG[status];
          const href = `/status/${status}`;
          const active = location === href;
          return (
            <Link
              key={status}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition-colors",
                active
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900"
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", cfg.dot)} />
              {cfg.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-2 py-3 border-t border-zinc-800/60">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
            location === "/settings"
              ? "bg-zinc-800 text-white"
              : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900"
          )}
        >
          <Settings size={15} />
          Settings
        </Link>
      </div>
    </aside>
  );
}
