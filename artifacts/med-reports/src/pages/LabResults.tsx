import { Link } from "wouter";
import { useListLabResults, useAnalyzeLabResult, getListLabResultsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  ai_analyzed: "bg-cyan-100 text-cyan-800",
  reviewed: "bg-emerald-100 text-emerald-800",
};

export default function LabResults() {
  const queryClient = useQueryClient();
  const { data: labResults, isLoading } = useListLabResults({});
  const analyzeLabResult = useAnalyzeLabResult();

  const handleAnalyze = async (id: number) => {
    await analyzeLabResult.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListLabResultsQueryKey() });
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Lab Results</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Laboratory submissions and AI analysis</p>
      </div>

      <div className="space-y-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 bg-muted animate-pulse rounded-lg" />
            ))
          : labResults?.map((lr) => (
              <div
                key={lr.id}
                className={cn(
                  "bg-card border rounded-lg p-5",
                  lr.criticalValues ? "border-red-300 bg-red-50" : "border-card-border"
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h2 className="text-sm font-semibold text-foreground">{lr.testName}</h2>
                      {lr.criticalValues && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white">
                          CRITICAL VALUES
                        </span>
                      )}
                      {lr.abnormalFlags && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                          Abnormal
                        </span>
                      )}
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[lr.status])}>
                        {lr.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Patient: {lr.patientName ?? `#${lr.patientId}`} · {lr.testDate}
                    </p>

                    {/* AI Summary */}
                    {lr.aiSummary && (
                      <div className="mt-3 p-3 rounded-md bg-background border border-border">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">AI Summary</p>
                        <p className="text-sm text-foreground">{lr.aiSummary}</p>
                      </div>
                    )}

                    {lr.aiInterpretation && (
                      <div className="mt-2 p-3 rounded-md bg-background border border-border">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">AI Interpretation</p>
                        <p className="text-sm text-foreground">{lr.aiInterpretation}</p>
                      </div>
                    )}
                  </div>

                  <div className="ml-4 shrink-0">
                    {lr.status === "pending" && (
                      <button
                        onClick={() => handleAnalyze(lr.id)}
                        disabled={analyzeLabResult.isPending}
                        className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-md font-medium hover:opacity-90 disabled:opacity-50"
                      >
                        {analyzeLabResult.isPending ? "Analyzing..." : "Analyze"}
                      </button>
                    )}
                    <Link href={`/patients/${lr.patientId}`} className="block text-xs text-primary hover:underline mt-2 text-center">
                      Patient
                    </Link>
                  </div>
                </div>

                {/* Raw Results (collapsible) */}
                <details className="mt-3">
                  <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                    View raw results
                  </summary>
                  <pre className="mt-2 text-xs text-foreground bg-muted rounded p-3 overflow-auto whitespace-pre-wrap font-mono">
                    {lr.rawResults}
                  </pre>
                </details>
              </div>
            ))}
        {!isLoading && labResults?.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">No lab results found</div>
        )}
      </div>
    </div>
  );
}
