import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { AppShell } from "@/components/layout/app-shell";
import { Dashboard } from "@/pages/dashboard";
import { ProjectDetail } from "@/pages/project-detail";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Landing() {
  const { login } = useAuth();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-zinc-950">
      <div className="text-center space-y-6 px-4">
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

function AuthGate({ children }: { children: React.ReactNode }) {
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

  return <AppShell>{children}</AppShell>;
}

function SettingsPage() {
  return (
    <div className="px-6 py-8 max-w-2xl">
      <h1 className="text-lg font-semibold text-white mb-6">Settings</h1>
      <div className="space-y-4 text-zinc-400 text-sm">
        <p>Studio OS settings and configuration will appear here.</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <AuthGate>
      <Switch>
        <Route path="/" component={() => <Dashboard />} />
        <Route path="/active" component={() => <Dashboard />} />
        <Route path="/completed" component={() => <Dashboard onlyCompleted />} />
        <Route path="/archive" component={() => <Dashboard onlyArchived />} />
        <Route path="/status/:status">
          {(params) => <Dashboard filterStatus={params.status} />}
        </Route>
        <Route path="/projects/:id">
          {(params) => <ProjectDetail id={parseInt(params.id)} />}
        </Route>
        <Route path="/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
    </AuthGate>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRoutes />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
