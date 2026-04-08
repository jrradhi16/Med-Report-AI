import { useGetDashboardStats, useGetRecentActivity, useGetModalityBreakdown, useGetReportStatusBreakdown } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

const MODALITY_COLORS: Record<string, string> = {
  xray: "#0ea5e9",
  mri: "#8b5cf6",
  ct_scan: "#22d3ee",
  ultrasound: "#10b981",
  pet: "#f59e0b",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "#94a3b8",
  pending_review: "#f59e0b",
  approved: "#10b981",
  rejected: "#ef4444",
  finalized: "#0ea5e9",
};

const SEVERITY_STYLES: Record<string, string> = {
  info: "border-l-primary bg-card",
  warning: "border-l-yellow-500 bg-yellow-50",
  critical: "border-l-red-500 bg-red-50",
};

const SEVERITY_DOT: Record<string, string> = {
  info: "bg-primary",
  warning: "bg-yellow-500",
  critical: "bg-red-500",
};

const ACTIVITY_LABELS: Record<string, string> = {
  study_uploaded: "Study Uploaded",
  ai_analysis_complete: "AI Analysis Complete",
  report_approved: "Report Approved",
  report_rejected: "Report Rejected",
  lab_result_added: "Lab Result Added",
  critical_finding: "Critical Finding",
};

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + " · " + d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity } = useGetRecentActivity({ limit: 12 });
  const { data: modalityBreakdown } = useGetModalityBreakdown();
  const { data: statusBreakdown } = useGetReportStatusBreakdown();

  const statCards = stats
    ? [
        { label: "Total Patients", value: stats.totalPatients, color: "text-primary" },
        { label: "Total Studies", value: stats.totalStudies, color: "text-violet-600" },
        { label: "Total Reports", value: stats.totalReports, color: "text-cyan-600" },
        { label: "Pending Review", value: stats.pendingReview, color: "text-amber-600" },
        { label: "Approved Today", value: stats.approvedToday, color: "text-emerald-600" },
        { label: "Critical Findings", value: stats.criticalFindings, color: "text-red-600" },
        { label: "AI Accuracy", value: `${Math.round(stats.aiAccuracyRate * 100)}%`, color: "text-primary" },
        { label: "Avg Turnaround", value: `${stats.avgTurnaroundHours}h`, color: "text-slate-600" },
      ]
    : [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">System overview and recent activity</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-4">
        {statsLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-lg p-4 animate-pulse h-24" />
            ))
          : statCards.map((s) => (
              <div key={s.label} className="bg-card border border-card-border rounded-lg p-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{s.label}</p>
                <p className={cn("text-3xl font-bold mt-1", s.color)}>{s.value}</p>
              </div>
            ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Modality Breakdown */}
        <div className="bg-card border border-card-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-foreground mb-4">Studies by Modality</h2>
          {modalityBreakdown && modalityBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={modalityBreakdown} barSize={28}>
                <XAxis dataKey="modality" tick={{ fontSize: 12 }} tickFormatter={(v) => v.replace("_", " ").toUpperCase()} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [val, "Studies"]} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {modalityBreakdown.map((entry) => (
                    <Cell key={entry.modality} fill={MODALITY_COLORS[entry.modality] ?? "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          )}
        </div>

        {/* Report Status Breakdown */}
        <div className="bg-card border border-card-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-foreground mb-4">Reports by Status</h2>
          {statusBreakdown && statusBreakdown.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={statusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={75} innerRadius={45}>
                    {statusBreakdown.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val, name) => [val, String(name).replace("_", " ")]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {statusBreakdown.map((s) => (
                  <div key={s.status} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLORS[s.status] ?? "#94a3b8" }} />
                      <span className="text-muted-foreground capitalize">{s.status.replace("_", " ")}</span>
                    </div>
                    <span className="font-semibold text-foreground">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-card border border-card-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-foreground mb-4">Recent Activity</h2>
        {activity && activity.length > 0 ? (
          <div className="space-y-2">
            {activity.map((item) => (
              <div key={item.id} className={cn("flex items-start gap-3 p-3 border-l-4 rounded-r-md", SEVERITY_STYLES[item.severity])}>
                <span className={cn("mt-1.5 h-2 w-2 rounded-full shrink-0", SEVERITY_DOT[item.severity])} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground uppercase tracking-wide">{ACTIVITY_LABELS[item.type] ?? item.type}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{formatTime(item.timestamp)}</span>
                  </div>
                  <p className="text-sm text-foreground mt-0.5">{item.description}</p>
                  {item.patientName && <p className="text-xs text-muted-foreground mt-0.5">Patient: {item.patientName}</p>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
        )}
      </div>
    </div>
  );
}
