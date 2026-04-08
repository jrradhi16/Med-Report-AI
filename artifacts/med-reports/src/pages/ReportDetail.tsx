import { useState } from "react";
import { Link } from "wouter";
import { useGetReport, useApproveReport, useRejectReport, useUpdateReport, getGetReportQueryKey, getListReportsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  pending_review: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  finalized: "bg-blue-100 text-blue-800",
};

export default function ReportDetail({ id }: { id: string }) {
  const reportId = parseInt(id);
  const queryClient = useQueryClient();
  const { data: report, isLoading } = useGetReport(reportId, { query: { enabled: !!reportId, queryKey: getGetReportQueryKey(reportId) } });
  const approveReport = useApproveReport();
  const rejectReport = useRejectReport();
  const updateReport = useUpdateReport();

  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewedBy, setReviewedBy] = useState("Dr. Radiologist");
  const [editing, setEditing] = useState(false);
  const [editFindings, setEditFindings] = useState("");
  const [editInterpretation, setEditInterpretation] = useState("");
  const [editRecommendations, setEditRecommendations] = useState("");

  const startEdit = () => {
    if (!report) return;
    setEditFindings(report.findings);
    setEditInterpretation(report.interpretation);
    setEditRecommendations(report.recommendations);
    setEditing(true);
  };

  const saveEdit = async () => {
    await updateReport.mutateAsync({
      id: reportId,
      data: { findings: editFindings, interpretation: editInterpretation, recommendations: editRecommendations },
    });
    queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(reportId) });
    setEditing(false);
  };

  const handleApprove = async () => {
    await approveReport.mutateAsync({ id: reportId, data: { reviewedBy, radiologistNotes: reviewNotes || null } });
    queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(reportId) });
    queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
  };

  const handleReject = async () => {
    await rejectReport.mutateAsync({ id: reportId, data: { reviewedBy, radiologistNotes: reviewNotes || null } });
    queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(reportId) });
    queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}
      </div>
    );
  }

  if (!report) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Report not found.</p>
        <Link href="/reports" className="text-primary hover:underline text-sm mt-2 inline-block">Back to Reports</Link>
      </div>
    );
  }

  const isPendingReview = report.status === "pending_review";
  const canEdit = report.status === "draft" || report.status === "pending_review";

  return (
    <div className="p-6 max-w-4xl space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/reports" className="hover:text-primary">Reports</Link>
        <span>/</span>
        <span className="text-foreground font-medium">Report #{report.id}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{report.patientName ?? `Patient #${report.patientId}`}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {report.modality?.replace("_", " ").toUpperCase()} · {report.bodyPart} · {new Date(report.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {report.aiGenerated && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-100 text-cyan-800">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
              AI Generated
            </span>
          )}
          <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium", STATUS_COLORS[report.status])}>
            {report.status.replace("_", " ")}
          </span>
        </div>
      </div>

      {/* Report Sections */}
      <div className="space-y-4">
        {editing ? (
          <div className="bg-card border border-card-border rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Edit Report</h2>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Findings</label>
              <textarea
                value={editFindings}
                onChange={(e) => setEditFindings(e.target.value)}
                rows={4}
                className="w-full border border-input rounded-md p-3 text-sm text-foreground bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Interpretation</label>
              <textarea
                value={editInterpretation}
                onChange={(e) => setEditInterpretation(e.target.value)}
                rows={3}
                className="w-full border border-input rounded-md p-3 text-sm text-foreground bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Recommendations</label>
              <textarea
                value={editRecommendations}
                onChange={(e) => setEditRecommendations(e.target.value)}
                rows={3}
                className="w-full border border-input rounded-md p-3 text-sm text-foreground bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={saveEdit} disabled={updateReport.isPending} className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50">
                {updateReport.isPending ? "Saving..." : "Save Changes"}
              </button>
              <button onClick={() => setEditing(false)} className="border border-border text-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-muted">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="bg-card border border-card-border rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Findings</h2>
                {canEdit && (
                  <button onClick={startEdit} className="text-xs text-primary hover:underline">Edit Report</button>
                )}
              </div>
              <p className="text-sm text-foreground leading-relaxed">{report.findings}</p>
            </div>

            <div className="bg-card border border-card-border rounded-lg p-5">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Interpretation</h2>
              <p className="text-sm text-foreground leading-relaxed">{report.interpretation}</p>
            </div>

            <div className="bg-card border border-card-border rounded-lg p-5">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Recommendations</h2>
              <p className="text-sm text-foreground leading-relaxed">{report.recommendations}</p>
            </div>

            {report.impressions && (
              <div className="bg-card border border-card-border rounded-lg p-5">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Impressions</h2>
                <p className="text-sm text-foreground leading-relaxed">{report.impressions}</p>
              </div>
            )}
          </>
        )}

        {/* Radiologist Review Panel */}
        {isPendingReview && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-amber-900 mb-4">Radiologist Review Required</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-amber-800 uppercase tracking-wide block mb-1">Reviewing Radiologist</label>
                <input
                  type="text"
                  value={reviewedBy}
                  onChange={(e) => setReviewedBy(e.target.value)}
                  className="w-full border border-amber-300 rounded-md p-2.5 text-sm bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-amber-400"
                  placeholder="Dr. Name, MD"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-amber-800 uppercase tracking-wide block mb-1">Notes (optional)</label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={3}
                  className="w-full border border-amber-300 rounded-md p-2.5 text-sm bg-white text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-amber-400"
                  placeholder="Additional notes or modifications..."
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleApprove}
                  disabled={approveReport.isPending || !reviewedBy}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2.5 rounded-md text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                  {approveReport.isPending ? "Approving..." : "Approve Report"}
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejectReport.isPending || !reviewedBy}
                  className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-md text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {rejectReport.isPending ? "Rejecting..." : "Reject Report"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Review result */}
        {(report.status === "approved" || report.status === "rejected") && report.reviewedBy && (
          <div className={cn("border rounded-lg p-5", report.status === "approved" ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200")}>
            <h2 className={cn("text-sm font-semibold mb-2", report.status === "approved" ? "text-emerald-900" : "text-red-900")}>
              {report.status === "approved" ? "Report Approved" : "Report Rejected"}
            </h2>
            <p className={cn("text-sm", report.status === "approved" ? "text-emerald-800" : "text-red-800")}>
              Reviewed by {report.reviewedBy} on {report.reviewedAt ? new Date(report.reviewedAt).toLocaleString() : ""}
            </p>
            {report.radiologistNotes && (
              <p className={cn("text-sm mt-2", report.status === "approved" ? "text-emerald-700" : "text-red-700")}>
                Notes: {report.radiologistNotes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Links */}
      <div className="flex gap-3">
        <Link href={`/studies/${report.studyId}`}>
          <a className="text-sm text-primary hover:underline">View Study</a>
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href={`/patients/${report.patientId}`}>
          <a className="text-sm text-primary hover:underline">Patient Record</a>
        </Link>
      </div>
    </div>
  );
}
