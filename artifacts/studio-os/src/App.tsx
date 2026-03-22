import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Landing() {
  const { login } = useAuth();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-zinc-950">
      <div className="text-center space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-zinc-500">
            Gattone Studios
          </p>
          <h1 className="text-4xl font-bold text-white tracking-tight">Studio OS</h1>
          <p className="text-zinc-400 text-sm max-w-xs mx-auto leading-relaxed">
            Internal operating system for managing projects, workflows, and creative work.
          </p>
        </div>
        <button
          onClick={login}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-zinc-900 text-sm font-semibold rounded-lg hover:bg-zinc-100 transition-colors"
        >
          Sign in with Replit
        </button>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tracking-widest uppercase text-zinc-500">Gattone Studios</span>
          <span className="text-zinc-700">/</span>
          <span className="text-sm font-semibold text-white">Studio OS</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-zinc-400">
            {user?.firstName ?? user?.email ?? "User"} · {user?.role ?? "viewer"}
          </span>
          <button
            onClick={logout}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-zinc-800 mx-auto flex items-center justify-center">
            <span className="text-zinc-400 text-xl">◈</span>
          </div>
          <h2 className="text-white font-semibold">Studio OS is ready</h2>
          <p className="text-zinc-500 text-sm max-w-xs mx-auto">
            The backend infrastructure and database are live. The full project management interface is coming in Phase 2.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-950 border border-emerald-800/50 text-emerald-400 text-xs font-medium mt-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
            Phase 1 complete — Auth &amp; API layer live
          </div>
        </div>
      </main>
    </div>
  );
}

function AuthGate() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-zinc-700 border-t-zinc-300 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Landing />;
  }

  return <Dashboard />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={AuthGate} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
