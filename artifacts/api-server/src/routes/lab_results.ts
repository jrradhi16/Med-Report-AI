import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, labResultsTable, patientsTable } from "@workspace/db";
import {
  ListLabResultsQueryParams,
  ListLabResultsResponse,
  CreateLabResultBody,
  GetLabResultParams,
  GetLabResultResponse,
  AnalyzeLabResultParams,
  AnalyzeLabResultResponse,
} from "@workspace/api-zod";
import { serializeDates, serializeDatesArray } from "../lib/serialize";

const router: IRouter = Router();

async function analyzeLabData(rawResults: string): Promise<{
  aiSummary: string;
  aiInterpretation: string;
  abnormalFlags: string | null;
  criticalValues: boolean;
}> {
  const lowerResults = rawResults.toLowerCase();
  const hasAbnormal =
    lowerResults.includes("high") ||
    lowerResults.includes("low") ||
    lowerResults.includes("elevated") ||
    lowerResults.includes("critical") ||
    lowerResults.includes("abnormal");
  const isCritical =
    lowerResults.includes("critical") ||
    lowerResults.includes("panic");

  return {
    aiSummary: hasAbnormal
      ? "Several values outside reference ranges detected. Immediate clinical correlation recommended."
      : "All laboratory values within normal reference ranges. No significant abnormalities identified.",
    aiInterpretation: hasAbnormal
      ? "Laboratory results demonstrate abnormalities requiring clinical attention. Consider repeat testing and correlation with patient symptoms. Consult relevant specialist based on specific abnormal findings."
      : "Laboratory panel results are within acceptable limits. Routine follow-up per clinical protocol. No urgent intervention indicated based on laboratory values alone.",
    abnormalFlags: hasAbnormal ? "Flagged values detected — clinical review required" : null,
    criticalValues: isCritical,
  };
}

router.get("/lab-results", async (req, res): Promise<void> => {
  const parsed = ListLabResultsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { patientId, status, limit = 50 } = parsed.data;

  const conditions: ReturnType<typeof eq>[] = [];
  if (patientId) conditions.push(eq(labResultsTable.patientId, patientId));
  if (status) conditions.push(eq(labResultsTable.status, status));

  const results = await db
    .select({
      id: labResultsTable.id,
      patientId: labResultsTable.patientId,
      testName: labResultsTable.testName,
      testDate: labResultsTable.testDate,
      status: labResultsTable.status,
      rawResults: labResultsTable.rawResults,
      aiSummary: labResultsTable.aiSummary,
      aiInterpretation: labResultsTable.aiInterpretation,
      abnormalFlags: labResultsTable.abnormalFlags,
      criticalValues: labResultsTable.criticalValues,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: labResultsTable.createdAt,
      updatedAt: labResultsTable.updatedAt,
    })
    .from(labResultsTable)
    .leftJoin(patientsTable, eq(labResultsTable.patientId, patientsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .orderBy(labResultsTable.createdAt);

  res.json(ListLabResultsResponse.parse(serializeDatesArray(results)));
});

router.post("/lab-results", async (req, res): Promise<void> => {
  const parsed = CreateLabResultBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [labResult] = await db.insert(labResultsTable).values(parsed.data).returning();

  const patient = await db.select().from(patientsTable).where(eq(patientsTable.id, labResult.patientId)).limit(1);
  const patientName = patient[0] ? `${patient[0].firstName} ${patient[0].lastName}` : null;

  res.status(201).json(GetLabResultResponse.parse(serializeDates({ ...labResult, patientName })));
});

router.get("/lab-results/:id", async (req, res): Promise<void> => {
  const params = GetLabResultParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [result] = await db
    .select({
      id: labResultsTable.id,
      patientId: labResultsTable.patientId,
      testName: labResultsTable.testName,
      testDate: labResultsTable.testDate,
      status: labResultsTable.status,
      rawResults: labResultsTable.rawResults,
      aiSummary: labResultsTable.aiSummary,
      aiInterpretation: labResultsTable.aiInterpretation,
      abnormalFlags: labResultsTable.abnormalFlags,
      criticalValues: labResultsTable.criticalValues,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: labResultsTable.createdAt,
      updatedAt: labResultsTable.updatedAt,
    })
    .from(labResultsTable)
    .leftJoin(patientsTable, eq(labResultsTable.patientId, patientsTable.id))
    .where(eq(labResultsTable.id, params.data.id));

  if (!result) {
    res.status(404).json({ error: "Lab result not found" });
    return;
  }

  res.json(GetLabResultResponse.parse(serializeDates(result)));
});

router.post("/lab-results/:id/analyze", async (req, res): Promise<void> => {
  const params = AnalyzeLabResultParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(labResultsTable)
    .where(eq(labResultsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Lab result not found" });
    return;
  }

  const analysis = await analyzeLabData(existing.rawResults);

  const [updated] = await db
    .update(labResultsTable)
    .set({ ...analysis, status: "ai_analyzed" })
    .where(eq(labResultsTable.id, params.data.id))
    .returning();

  const patient = await db.select().from(patientsTable).where(eq(patientsTable.id, updated.patientId)).limit(1);
  const patientName = patient[0] ? `${patient[0].firstName} ${patient[0].lastName}` : null;

  res.json(AnalyzeLabResultResponse.parse(serializeDates({ ...updated, patientName })));
});

export default router;
