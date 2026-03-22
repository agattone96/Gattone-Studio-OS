import { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { useAuth } from "@workspace/replit-auth-web";
import { LogOut, User } from "lucide-react";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, logout } = useAuth();

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-white overflow-hidden">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="flex items-center justify-end gap-3 px-5 py-3 border-b border-zinc-800/60 bg-zinc-950 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center">
                {user?.profileImageUrl ? (
                  <img src={user.profileImageUrl} alt="" className="w-6 h-6 rounded-full object-cover" />
                ) : (
                  <User size={12} />
                )}
              </div>
              <span>{user?.firstName ?? user?.email ?? "User"}</span>
              {user?.role && (
                <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 text-[10px] uppercase tracking-wider">
                  {user.role}
                </span>
              )}
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </header>
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
