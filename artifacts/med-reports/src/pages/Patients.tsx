import { useState } from "react";
import { Link } from "wouter";
import { useListPatients } from "@workspace/api-client-react";

export default function Patients() {
  const [search, setSearch] = useState("");
  const { data: patients, isLoading } = useListPatients(search ? { search } : {});

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Patients</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Patient registry</p>
        </div>
      </div>

      <div>
        <input
          type="search"
          placeholder="Search by name or MRN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-border rounded-md px-3 py-1.5 text-sm bg-card text-foreground w-72 focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="bg-card border border-card-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Name</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">MRN</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date of Birth</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Contact</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                    ))}
                  </tr>
                ))
              : patients?.map((patient) => (
                  <tr key={patient.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/patients/${patient.id}`} className="font-medium text-primary hover:underline">
                        {patient.firstName} {patient.lastName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">{patient.mrn}</td>
                    <td className="px-4 py-3 text-muted-foreground">{patient.dateOfBirth}</td>
                    <td className="px-4 py-3 text-foreground capitalize">{patient.gender.replace("_", " ")}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{patient.email ?? patient.phone ?? "—"}</td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!isLoading && patients?.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">No patients found</div>
        )}
      </div>
    </div>
  );
}
