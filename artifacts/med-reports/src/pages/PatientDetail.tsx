import { Link } from "wouter";
import { useGetPatient, useListStudies, useListReports, useListLabResults, getGetPatientQueryKey } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-800",
  ai_complete: "bg-cyan-100 text-cyan-800",
  radiologist_review: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  draft: "bg-slate-100 text-slate-700",
  pending_review: "bg-amber-100 text-amber-800",
  finalized: "bg-blue-100 text-blue-800",
};

export default function PatientDetail({ id }: { id: string }) {
  const patientId = parseInt(id);
  const { data: patient, isLoading } = useGetPatient(patientId, { query: { enabled: !!patientId, queryKey: getGetPatientQueryKey(patientId) } });
  const { data: studies } = useListStudies({ patientId });
  const { data: reports } = useListReports({ patientId });
  const { data: labResults } = useListLabResults({ patientId });

  if (isLoading) {
    return <div className="p-6 space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}</div>;
  }

  if (!patient) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Patient not found.</p>
        <Link href="/patients" className="text-primary hover:underline text-sm mt-2 inline-block">Back to Patients</Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl space-y-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/patients" className="hover:text-primary">Patients</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{patient.firstName} {patient.lastName}</span>
      </div>

      {/* Patient Info */}
      <div className="bg-card border border-card-border rounded-lg p-5">
        <h1 className="text-2xl font-bold text-foreground mb-1">{patient.firstName} {patient.lastName}</h1>
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">MRN</p>
            <p className="text-sm font-mono text-foreground mt-0.5">{patient.mrn}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Date of Birth</p>
            <p className="text-sm text-foreground mt-0.5">{patient.dateOfBirth}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Gender</p>
            <p className="text-sm text-foreground mt-0.5 capitalize">{patient.gender.replace("_", " ")}</p>
          </div>
          {patient.email && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Email</p>
              <p className="text-sm text-foreground mt-0.5">{patient.email}</p>
            </div>
          )}
          {patient.phone && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Phone</p>
              <p className="text-sm text-foreground mt-0.5">{patient.phone}</p>
            </div>
          )}
          {patient.notes && (
            <div className="col-span-3">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Clinical Notes</p>
              <p className="text-sm text-foreground mt-0.5">{patient.notes}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Studies */}
        <div className="bg-card border border-card-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-foreground">Studies ({studies?.length ?? 0})</h2>
            <Link href={`/studies?patientId=${patientId}`}><a className="text-xs text-primary hover:underline">View all</a></Link>
          </div>
          <div className="space-y-2">
            {studies?.slice(0, 5).map((s) => (
              <Link key={s.id} href={`/studies/${s.id}`}>
                <a className="flex items-center justify-between p-2 rounded-md hover:bg-muted transition-colors cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-foreground">{s.modality.replace("_", " ").toUpperCase()} — {s.bodyPart}</p>
                    <p className="text-xs text-muted-foreground">{s.studyDate}</p>
                  </div>
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[s.status])}>
                    {s.status.replace(/_/g, " ")}
                  </span>
                </a>
              </Link>
            ))}
            {(!studies || studies.length === 0) && <p className="text-sm text-muted-foreground">No studies</p>}
          </div>
        </div>

        {/* Reports */}
        <div className="bg-card border border-card-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-foreground">Reports ({reports?.length ?? 0})</h2>
            <Link href={`/reports?patientId=${patientId}`}><a className="text-xs text-primary hover:underline">View all</a></Link>
          </div>
          <div className="space-y-2">
            {reports?.slice(0, 5).map((r) => (
              <Link key={r.id} href={`/reports/${r.id}`}>
                <a className="flex items-center justify-between p-2 rounded-md hover:bg-muted transition-colors cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-foreground">{r.modality?.replace("_", " ").toUpperCase() ?? "Report"} #{r.id}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[r.status])}>
                    {r.status.replace(/_/g, " ")}
                  </span>
                </a>
              </Link>
            ))}
            {(!reports || reports.length === 0) && <p className="text-sm text-muted-foreground">No reports</p>}
          </div>
        </div>
      </div>

      {/* Lab Results */}
      <div className="bg-card border border-card-border rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Lab Results ({labResults?.length ?? 0})</h2>
          <Link href="/lab-results" className="text-xs text-primary hover:underline">View all</Link>
        </div>
        <div className="space-y-2">
          {labResults?.slice(0, 5).map((lr) => (
            <div key={lr.id} className="flex items-center justify-between p-2 rounded-md border border-border">
              <div>
                <p className="text-sm font-medium text-foreground">{lr.testName}</p>
                <p className="text-xs text-muted-foreground">{lr.testDate}</p>
              </div>
              <div className="flex items-center gap-2">
                {lr.criticalValues && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">CRITICAL</span>
                )}
                <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_COLORS[lr.status] ?? "bg-slate-100 text-slate-700")}>
                  {lr.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
          {(!labResults || labResults.length === 0) && <p className="text-sm text-muted-foreground">No lab results</p>}
        </div>
      </div>
    </div>
  );
}
