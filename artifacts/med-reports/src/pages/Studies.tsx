import { useState } from "react";
import { Link } from "wouter";
import { useListStudies, useAnalyzeStudy, getListStudiesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const MODALITIES = ["", "xray", "mri", "ct_scan", "ultrasound", "pet"] as const;
const STATUSES = ["", "pending", "processing", "ai_complete", "radiologist_review", "approved", "rejected"] as const;
const URGENCY_COLORS: Record<string, string> = {
  routine: "bg-slate-100 text-slate-700",
  urgent: "bg-yellow-100 text-yellow-800",
  stat: "bg-red-100 text-red-800",
};
const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-800",
  ai_complete: "bg-cyan-100 text-cyan-800",
  radiologist_review: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

export default function Studies() {
  const [modality, setModality] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const queryClient = useQueryClient();

  const params = {
    ...(modality ? { modality: modality as "xray" | "mri" | "ct_scan" | "ultrasound" | "pet" } : {}),
    ...(status ? { status: status as "pending" | "processing" | "ai_complete" | "radiologist_review" | "approved" | "rejected" } : {}),
  };

  const { data: studies, isLoading } = useListStudies(params);
  const analyzeStudy = useAnalyzeStudy();

  const handleAnalyze = async (e: React.MouseEvent, studyId: number) => {
    e.preventDefault();
    e.stopPropagation();
    await analyzeStudy.mutateAsync({ id: studyId });
    queryClient.invalidateQueries({ queryKey: getListStudiesQueryKey() });
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Studies</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Diagnostic imaging queue</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <select
          className="text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground"
          value={modality}
          onChange={(e) => setModality(e.target.value)}
        >
          <option value="">All Modalities</option>
          {MODALITIES.filter(Boolean).map((m) => (
            <option key={m} value={m}>{m.replace("_", " ").toUpperCase()}</option>
          ))}
        </select>
        <select
          className="text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map((s) => (
            <option key={s} value={s}>{s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Patient</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Modality</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Body Part</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Urgency</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                    ))}
                  </tr>
                ))
              : studies?.map((study) => (
                  <tr key={study.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/studies/${study.id}`} className="font-medium text-primary hover:underline">
                        {study.patientName ?? `Patient #${study.patientId}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-foreground">{study.modality.replace("_", " ").toUpperCase()}</td>
                    <td className="px-4 py-3 text-foreground">{study.bodyPart}</td>
                    <td className="px-4 py-3 text-muted-foreground">{study.studyDate}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[study.status] ?? "bg-slate-100 text-slate-700")}>
                        {study.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase", URGENCY_COLORS[study.urgencyLevel] ?? "bg-slate-100 text-slate-700")}>
                        {study.urgencyLevel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link href={`/studies/${study.id}`} className="text-xs text-primary hover:underline font-medium">
                          View
                        </Link>
                        {(study.status === "pending" || study.status === "ai_complete") && (
                          <button
                            onClick={(e) => handleAnalyze(e, study.id)}
                            disabled={analyzeStudy.isPending}
                            className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded hover:opacity-90 font-medium disabled:opacity-50"
                          >
                            {analyzeStudy.isPending ? "Analyzing..." : "Analyze"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!isLoading && studies?.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">No studies found</div>
        )}
      </div>
    </div>
  );
}
