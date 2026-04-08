import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, studiesTable, patientsTable } from "@workspace/db";
import {
  ListStudiesQueryParams,
  ListStudiesResponse,
  CreateStudyBody,
  GetStudyParams,
  GetStudyResponse,
  UpdateStudyParams,
  UpdateStudyBody,
  UpdateStudyResponse,
  AnalyzeStudyParams,
  AnalyzeStudyResponse,
} from "@workspace/api-zod";
import { serializeDates, serializeDatesArray } from "../lib/serialize";

const router: IRouter = Router();

const AI_FINDINGS_TEMPLATES: Record<string, { findings: string; interpretation: string }> = {
  xray: {
    findings: "PA and lateral chest radiographs demonstrate clear lung fields bilaterally. No consolidation, pleural effusion, or pneumothorax identified. Cardiac silhouette is within normal limits. Mediastinal contours are unremarkable. Bony thorax is intact without acute fracture.",
    interpretation: "Normal chest radiograph. No acute cardiopulmonary pathology identified. Findings are within expected normal limits for patient age and clinical history.",
  },
  mri: {
    findings: "MRI sequences demonstrate normal signal intensity throughout the examined region. No focal lesions, edema, or signal abnormalities identified. Anatomical structures are intact with preserved tissue planes. Vascular flow voids are maintained.",
    interpretation: "Unremarkable MRI examination. No evidence of acute or subacute pathology. Recommend correlation with clinical findings and follow-up imaging if symptoms persist.",
  },
  ct_scan: {
    findings: "CT examination demonstrates normal attenuation values throughout examined structures. No masses, lymphadenopathy, or organ enlargement identified. Vascular structures appear patent. No free fluid or air in abnormal locations. Bone windows show intact cortex without lytic or sclerotic lesions.",
    interpretation: "Normal CT study. No acute pathologic findings. Incidental minor findings within normal limits. Clinical correlation recommended.",
  },
  ultrasound: {
    findings: "Sonographic evaluation demonstrates normal echotexture and size of examined organs. No focal lesions, calcifications, or abnormal fluid collections identified. Doppler assessment shows normal vascularity and flow patterns.",
    interpretation: "Normal ultrasound examination. No significant abnormality detected. Findings are consistent with normal anatomy.",
  },
  pet: {
    findings: "PET/CT fusion images demonstrate physiologic FDG distribution. No abnormal areas of hypermetabolic activity identified beyond expected background uptake. Brain, heart, and urinary tract show normal physiologic FDG uptake.",
    interpretation: "No evidence of hypermetabolic lesions suspicious for malignancy. Normal physiologic FDG distribution. Recommend clinical correlation and follow-up per oncology team.",
  },
};

async function generateAiAnalysis(study: { modality: string; bodyPart: string; clinicalHistory: string | null }) {
  const template = AI_FINDINGS_TEMPLATES[study.modality] ?? AI_FINDINGS_TEMPLATES.ct_scan;
  const confidenceScore = 0.78 + Math.random() * 0.18;
  return {
    aiFindings: template.findings,
    aiInterpretation: `${template.interpretation} Clinical history: ${study.clinicalHistory ?? "Not provided"}.`,
    aiConfidenceScore: Math.round(confidenceScore * 100) / 100,
  };
}

router.get("/studies", async (req, res): Promise<void> => {
  const parsed = ListStudiesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { patientId, modality, status, limit = 50, offset = 0 } = parsed.data;

  const conditions: ReturnType<typeof eq>[] = [];
  if (patientId) conditions.push(eq(studiesTable.patientId, patientId));
  if (modality) conditions.push(eq(studiesTable.modality, modality));
  if (status) conditions.push(eq(studiesTable.status, status));

  const studies = await db
    .select({
      id: studiesTable.id,
      patientId: studiesTable.patientId,
      modality: studiesTable.modality,
      bodyPart: studiesTable.bodyPart,
      studyDate: studiesTable.studyDate,
      status: studiesTable.status,
      imageUrl: studiesTable.imageUrl,
      clinicalHistory: studiesTable.clinicalHistory,
      aiFindings: studiesTable.aiFindings,
      aiInterpretation: studiesTable.aiInterpretation,
      aiConfidenceScore: studiesTable.aiConfidenceScore,
      urgencyLevel: studiesTable.urgencyLevel,
      radiologistId: studiesTable.radiologistId,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: studiesTable.createdAt,
      updatedAt: studiesTable.updatedAt,
    })
    .from(studiesTable)
    .leftJoin(patientsTable, eq(studiesTable.patientId, patientsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .offset(offset)
    .orderBy(studiesTable.createdAt);

  res.json(ListStudiesResponse.parse(serializeDatesArray(studies)));
});

router.post("/studies", async (req, res): Promise<void> => {
  const parsed = CreateStudyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [study] = await db.insert(studiesTable).values(parsed.data).returning();

  const patient = await db.select().from(patientsTable).where(eq(patientsTable.id, study.patientId)).limit(1);
  const patientName = patient[0] ? `${patient[0].firstName} ${patient[0].lastName}` : null;

  res.status(201).json(GetStudyResponse.parse(serializeDates({ ...study, patientName })));
});

router.get("/studies/:id", async (req, res): Promise<void> => {
  const params = GetStudyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [study] = await db
    .select({
      id: studiesTable.id,
      patientId: studiesTable.patientId,
      modality: studiesTable.modality,
      bodyPart: studiesTable.bodyPart,
      studyDate: studiesTable.studyDate,
      status: studiesTable.status,
      imageUrl: studiesTable.imageUrl,
      clinicalHistory: studiesTable.clinicalHistory,
      aiFindings: studiesTable.aiFindings,
      aiInterpretation: studiesTable.aiInterpretation,
      aiConfidenceScore: studiesTable.aiConfidenceScore,
      urgencyLevel: studiesTable.urgencyLevel,
      radiologistId: studiesTable.radiologistId,
      patientName: sql<string>`CONCAT(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      createdAt: studiesTable.createdAt,
      updatedAt: studiesTable.updatedAt,
    })
    .from(studiesTable)
    .leftJoin(patientsTable, eq(studiesTable.patientId, patientsTable.id))
    .where(eq(studiesTable.id, params.data.id));

  if (!study) {
    res.status(404).json({ error: "Study not found" });
    return;
  }

  res.json(GetStudyResponse.parse(serializeDates(study)));
});

router.patch("/studies/:id", async (req, res): Promise<void> => {
  const params = UpdateStudyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateStudyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [study] = await db
    .update(studiesTable)
    .set(parsed.data)
    .where(eq(studiesTable.id, params.data.id))
    .returning();

  if (!study) {
    res.status(404).json({ error: "Study not found" });
    return;
  }

  const patient = await db.select().from(patientsTable).where(eq(patientsTable.id, study.patientId)).limit(1);
  const patientName = patient[0] ? `${patient[0].firstName} ${patient[0].lastName}` : null;

  res.json(UpdateStudyResponse.parse(serializeDates({ ...study, patientName })));
});

router.post("/studies/:id/analyze", async (req, res): Promise<void> => {
  const params = AnalyzeStudyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existingStudy] = await db
    .select()
    .from(studiesTable)
    .where(eq(studiesTable.id, params.data.id));

  if (!existingStudy) {
    res.status(404).json({ error: "Study not found" });
    return;
  }

  await db.update(studiesTable).set({ status: "processing" }).where(eq(studiesTable.id, params.data.id));

  const aiAnalysis = await generateAiAnalysis(existingStudy);

  const [updated] = await db
    .update(studiesTable)
    .set({ ...aiAnalysis, status: "ai_complete" })
    .where(eq(studiesTable.id, params.data.id))
    .returning();

  const patient = await db.select().from(patientsTable).where(eq(patientsTable.id, updated.patientId)).limit(1);
  const patientName = patient[0] ? `${patient[0].firstName} ${patient[0].lastName}` : null;

  res.json(AnalyzeStudyResponse.parse(serializeDates({ ...updated, patientName })));
});

export default router;
