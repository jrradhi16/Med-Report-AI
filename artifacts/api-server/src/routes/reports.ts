import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, reportsTable, patientsTable, studiesTable } from "@workspace/db";
import {
  ListReportsQueryParams,
  ListReportsResponse,
  CreateReportBody,
  GetReportParams,
  GetReportResponse,
  UpdateReportParams,
  UpdateReportBody,
  UpdateReportResponse,
  ApproveReportParams,
  ApproveReportBody,
  ApproveReportResponse,
  RejectReportParams,
  RejectReportBody,
  RejectReportResponse,
} from "@workspace/api-zod";
import { serializeDates, serializeDatesArray } from "../lib/serialize";

const router: IRouter = Router();

async function getReportWithDetails(id: number) {
  const [report] = await db
    .select({
      id: reportsTable.id,
      studyId: reportsTable.studyId,
      patientId: reportsTable.patientId,
      status: reportsTable.status,
      findings: reportsTable.findings,
      interpretation: reportsTable.interpretation,
      recommendations: reportsTable.recommendations,
      impressions: reportsTable.impressions,
      aiGenerated: reportsTable.aiGenerated,
      radiologistNotes: reportsTable.radiologistNotes,
      reviewedBy: reportsTable.reviewedBy,
      reviewedAt: reportsTable.reviewedAt,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      modality: studiesTable.modality,
      bodyPart: studiesTable.bodyPart,
      createdAt: reportsTable.createdAt,
      updatedAt: reportsTable.updatedAt,
    })
    .from(reportsTable)
    .leftJoin(patientsTable, eq(reportsTable.patientId, patientsTable.id))
    .leftJoin(studiesTable, eq(reportsTable.studyId, studiesTable.id))
    .where(eq(reportsTable.id, id));
  return report;
}

router.get("/reports", async (req, res): Promise<void> => {
  const parsed = ListReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { patientId, studyId, status, limit = 50, offset = 0 } = parsed.data;

  const conditions: ReturnType<typeof eq>[] = [];
  if (patientId) conditions.push(eq(reportsTable.patientId, patientId));
  if (studyId) conditions.push(eq(reportsTable.studyId, studyId));
  if (status) conditions.push(eq(reportsTable.status, status));

  const reports = await db
    .select({
      id: reportsTable.id,
      studyId: reportsTable.studyId,
      patientId: reportsTable.patientId,
      status: reportsTable.status,
      findings: reportsTable.findings,
      interpretation: reportsTable.interpretation,
      recommendations: reportsTable.recommendations,
      impressions: reportsTable.impressions,
      aiGenerated: reportsTable.aiGenerated,
      radiologistNotes: reportsTable.radiologistNotes,
      reviewedBy: reportsTable.reviewedBy,
      reviewedAt: reportsTable.reviewedAt,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      modality: studiesTable.modality,
      bodyPart: studiesTable.bodyPart,
      createdAt: reportsTable.createdAt,
      updatedAt: reportsTable.updatedAt,
    })
    .from(reportsTable)
    .leftJoin(patientsTable, eq(reportsTable.patientId, patientsTable.id))
    .leftJoin(studiesTable, eq(reportsTable.studyId, studiesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .offset(offset)
    .orderBy(reportsTable.createdAt);

  res.json(ListReportsResponse.parse(serializeDatesArray(reports)));
});

router.post("/reports", async (req, res): Promise<void> => {
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db.insert(reportsTable).values(parsed.data).returning();
  const full = await getReportWithDetails(report.id);
  res.status(201).json(GetReportResponse.parse(serializeDates(full!)));
});

router.get("/reports/:id", async (req, res): Promise<void> => {
  const params = GetReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const report = await getReportWithDetails(params.data.id);

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.json(GetReportResponse.parse(serializeDates(report)));
});

router.patch("/reports/:id", async (req, res): Promise<void> => {
  const params = UpdateReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db
    .update(reportsTable)
    .set(parsed.data)
    .where(eq(reportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  const full = await getReportWithDetails(report.id);
  res.json(UpdateReportResponse.parse(serializeDates(full!)));
});

router.post("/reports/:id/approve", async (req, res): Promise<void> => {
  const params = ApproveReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ApproveReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db
    .update(reportsTable)
    .set({
      status: "approved",
      reviewedBy: parsed.data.reviewedBy,
      reviewedAt: new Date(),
      radiologistNotes: parsed.data.radiologistNotes ?? null,
    })
    .where(eq(reportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  const full = await getReportWithDetails(report.id);
  res.json(ApproveReportResponse.parse(serializeDates(full!)));
});

router.post("/reports/:id/reject", async (req, res): Promise<void> => {
  const params = RejectReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = RejectReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db
    .update(reportsTable)
    .set({
      status: "rejected",
      reviewedBy: parsed.data.reviewedBy,
      reviewedAt: new Date(),
      radiologistNotes: parsed.data.radiologistNotes ?? null,
    })
    .where(eq(reportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  const full = await getReportWithDetails(report.id);
  res.json(RejectReportResponse.parse(serializeDates(full!)));
});

export default router;
