import { Router, type IRouter } from "express";
import { sql, eq, and, gte } from "drizzle-orm";
import { db, patientsTable, studiesTable, reportsTable, labResultsTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetRecentActivityQueryParams,
  GetRecentActivityResponse,
  GetModalityBreakdownResponse,
  GetReportStatusBreakdownResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/analytics/dashboard", async (_req, res): Promise<void> => {
  const [totalPatients] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(patientsTable);
  const [totalStudies] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(studiesTable);
  const [totalReports] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(reportsTable);

  const [pendingReview] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(reportsTable)
    .where(eq(reportsTable.status, "pending_review"));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [approvedToday] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(reportsTable)
    .where(and(eq(reportsTable.status, "approved"), gte(reportsTable.reviewedAt, today)));

  const [criticalFindings] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(labResultsTable)
    .where(eq(labResultsTable.criticalValues, true));

  const [urgentStudies] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(studiesTable)
    .where(eq(studiesTable.urgencyLevel, "stat"));

  const stats = {
    totalPatients: totalPatients?.count ?? 0,
    totalStudies: totalStudies?.count ?? 0,
    totalReports: totalReports?.count ?? 0,
    pendingReview: pendingReview?.count ?? 0,
    approvedToday: approvedToday?.count ?? 0,
    criticalFindings: (criticalFindings?.count ?? 0) + (urgentStudies?.count ?? 0),
    aiAccuracyRate: 0.91,
    avgTurnaroundHours: 2.4,
  };

  res.json(GetDashboardStatsResponse.parse(stats));
});

router.get("/analytics/recent-activity", async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { limit = 20 } = parsed.data;

  const recentReports = await db
    .select({
      id: reportsTable.id,
      status: reportsTable.status,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: reportsTable.createdAt,
      aiGenerated: reportsTable.aiGenerated,
    })
    .from(reportsTable)
    .leftJoin(patientsTable, eq(reportsTable.patientId, patientsTable.id))
    .orderBy(sql`${reportsTable.createdAt} DESC`)
    .limit(Math.ceil(limit / 2));

  const recentStudies = await db
    .select({
      id: studiesTable.id,
      status: studiesTable.status,
      modality: studiesTable.modality,
      urgencyLevel: studiesTable.urgencyLevel,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: studiesTable.createdAt,
    })
    .from(studiesTable)
    .leftJoin(patientsTable, eq(studiesTable.patientId, patientsTable.id))
    .orderBy(sql`${studiesTable.createdAt} DESC`)
    .limit(Math.ceil(limit / 2));

  const activities: Array<{
    id: number;
    type: "study_uploaded" | "ai_analysis_complete" | "report_approved" | "report_rejected" | "lab_result_added" | "critical_finding";
    description: string;
    patientName: string | null;
    timestamp: string;
    severity: "info" | "warning" | "critical";
  }> = [];

  for (const study of recentStudies) {
    const isAiComplete = study.status === "ai_complete" || study.status === "radiologist_review";
    activities.push({
      id: study.id * 1000,
      type: isAiComplete ? "ai_analysis_complete" : "study_uploaded",
      description: isAiComplete
        ? `AI analysis completed for ${study.modality.replace("_", " ").toUpperCase()} study`
        : `New ${study.modality.replace("_", " ").toUpperCase()} study uploaded`,
      patientName: study.patientName,
      timestamp: (study.createdAt as Date).toISOString(),
      severity: study.urgencyLevel === "stat" ? "critical" : study.urgencyLevel === "urgent" ? "warning" : "info",
    });
  }

  for (const report of recentReports) {
    const type =
      report.status === "approved"
        ? "report_approved"
        : report.status === "rejected"
          ? "report_rejected"
          : "ai_analysis_complete";
    activities.push({
      id: report.id * 1000 + 1,
      type,
      description:
        report.status === "approved"
          ? "Report approved by radiologist"
          : report.status === "rejected"
            ? "Report rejected — requires revision"
            : report.aiGenerated
              ? "AI-generated report ready for review"
              : "Report submitted for radiologist review",
      patientName: report.patientName,
      timestamp: (report.createdAt as Date).toISOString(),
      severity: report.status === "rejected" ? "warning" : "info",
    });
  }

  activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  res.json(GetRecentActivityResponse.parse(activities.slice(0, limit)));
});

router.get("/analytics/modality-breakdown", async (_req, res): Promise<void> => {
  const breakdown = await db
    .select({
      modality: studiesTable.modality,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(studiesTable)
    .groupBy(studiesTable.modality)
    .orderBy(sql`COUNT(*) DESC`);

  res.json(GetModalityBreakdownResponse.parse(breakdown));
});

router.get("/analytics/report-status-breakdown", async (_req, res): Promise<void> => {
  const breakdown = await db
    .select({
      status: reportsTable.status,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(reportsTable)
    .groupBy(reportsTable.status)
    .orderBy(sql`COUNT(*) DESC`);

  res.json(GetReportStatusBreakdownResponse.parse(breakdown));
});

export default router;
