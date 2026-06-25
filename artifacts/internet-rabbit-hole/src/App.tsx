import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import Explorer from "@/pages/explorer";
import Library from "@/pages/library";
import SavedMap from "@/pages/saved-map";
import SharedMap from "@/pages/shared-map";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Explorer} />
      <Route path="/maps" component={Library} />
      <Route path="/map/:id" component={SavedMap} />
      <Route path="/shared/:token" component={SharedMap} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Force dark mode on body
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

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
