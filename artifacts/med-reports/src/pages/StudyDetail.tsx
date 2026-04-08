import { Link } from "wouter";
import { useGetStudy, useAnalyzeStudy, getGetStudyQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-800",
  ai_complete: "bg-cyan-100 text-cyan-800",
  radiologist_review: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

const URGENCY_COLORS: Record<string, string> = {
  routine: "bg-slate-100 text-slate-700",
  urgent: "bg-yellow-100 text-yellow-800",
  stat: "bg-red-100 text-red-800",
};

export default function StudyDetail({ id }: { id: string }) {
  const studyId = parseInt(id);
  const queryClient = useQueryClient();
  const { data: study, isLoading } = useGetStudy(studyId, { query: { enabled: !!studyId, queryKey: getGetStudyQueryKey(studyId) } });
  const analyzeStudy = useAnalyzeStudy();

  const handleAnalyze = async () => {
    await analyzeStudy.mutateAsync({ id: studyId });
    queryClient.invalidateQueries({ queryKey: getGetStudyQueryKey(studyId) });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="h-48 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!study) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Study not found.</p>
        <Link href="/studies" className="text-primary hover:underline text-sm mt-2 inline-block">Back to Studies</Link>
      </div>
    );
  }

  const confidence = study.aiConfidenceScore != null ? Math.round(study.aiConfidenceScore * 100) : null;

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/studies" className="hover:text-primary">Studies</Link>
        <span>/</span>
        <span className="text-foreground font-medium">Study #{study.id}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{study.modality.replace("_", " ").toUpperCase()} — {study.bodyPart}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Patient: {study.patientName ?? `#${study.patientId}`} · {study.studyDate}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold uppercase", URGENCY_COLORS[study.urgencyLevel])}>
            {study.urgencyLevel}
          </span>
          <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium", STATUS_COLORS[study.status])}>
            {study.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Image Panel */}
        <div className="col-span-1 bg-card border border-card-border rounded-lg p-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Diagnostic Image</h2>
          {study.imageUrl ? (
            <img src={study.imageUrl} alt="Diagnostic scan" className="w-full rounded-md object-cover" />
          ) : (
            <div className="aspect-square bg-slate-900 rounded-md flex items-center justify-center">
              <div className="text-center">
                <div className="h-16 w-16 mx-auto mb-2 text-slate-600">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M4.5 12.5l3.5 3.5 4-4"/><circle cx="12" cy="12" r="9"/>
                  </svg>
                </div>
                <p className="text-xs text-slate-500">{study.modality.replace("_", " ").toUpperCase()}</p>
                <p className="text-xs text-slate-600 mt-1">Image not uploaded</p>
              </div>
            </div>
          )}
          {study.clinicalHistory && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Clinical History</p>
              <p className="text-sm text-foreground">{study.clinicalHistory}</p>
            </div>
          )}
        </div>

        {/* AI Analysis */}
        <div className="col-span-2 space-y-4">
          {study.status === "pending" ? (
            <div className="bg-card border border-card-border rounded-lg p-6 text-center">
              <p className="text-muted-foreground text-sm mb-4">This study has not been analyzed by AI yet.</p>
              <button
                onClick={handleAnalyze}
                disabled={analyzeStudy.isPending}
                className="bg-primary text-primary-foreground px-5 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {analyzeStudy.isPending ? "Running AI Analysis..." : "Run AI Analysis"}
              </button>
            </div>
          ) : (
            <>
              {/* AI Confidence */}
              {confidence != null && (
                <div className="bg-card border border-card-border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">AI Confidence Score</h2>
                    <span className={cn("text-sm font-bold", confidence >= 90 ? "text-emerald-600" : confidence >= 75 ? "text-amber-600" : "text-red-600")}>
                      {confidence}%
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all", confidence >= 90 ? "bg-emerald-500" : confidence >= 75 ? "bg-amber-500" : "bg-red-500")}
                      style={{ width: `${confidence}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {confidence >= 90 ? "High confidence — suitable for expedited review" : confidence >= 75 ? "Moderate confidence — standard radiologist review" : "Lower confidence — detailed radiologist review required"}
                  </p>
                </div>
              )}

              {/* AI Findings */}
              {study.aiFindings && (
                <div className="bg-card border border-card-border rounded-lg p-4">
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">AI Findings</h2>
                  <p className="text-sm text-foreground leading-relaxed">{study.aiFindings}</p>
                </div>
              )}

              {/* AI Interpretation */}
              {study.aiInterpretation && (
                <div className="bg-card border border-card-border rounded-lg p-4">
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">AI Interpretation</h2>
                  <p className="text-sm text-foreground leading-relaxed">{study.aiInterpretation}</p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Link href={`/reports?studyId=${study.id}`}>
                  <a className="text-sm bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:opacity-90">
                    View Reports
                  </a>
                </Link>
                <Link href={`/patients/${study.patientId}`}>
                  <a className="text-sm border border-border text-foreground px-4 py-2 rounded-md font-medium hover:bg-muted">
                    Patient Record
                  </a>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
