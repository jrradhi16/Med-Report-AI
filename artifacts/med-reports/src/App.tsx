import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Studies from "@/pages/Studies";
import StudyDetail from "@/pages/StudyDetail";
import Reports from "@/pages/Reports";
import ReportDetail from "@/pages/ReportDetail";
import Patients from "@/pages/Patients";
import PatientDetail from "@/pages/PatientDetail";
import LabResults from "@/pages/LabResults";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/studies" component={Studies} />
        <Route path="/studies/:id">
          {(params) => <StudyDetail id={params.id!} />}
        </Route>
        <Route path="/reports" component={Reports} />
        <Route path="/reports/:id">
          {(params) => <ReportDetail id={params.id!} />}
        </Route>
        <Route path="/patients" component={Patients} />
        <Route path="/patients/:id">
          {(params) => <PatientDetail id={params.id!} />}
        </Route>
        <Route path="/lab-results" component={LabResults} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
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
