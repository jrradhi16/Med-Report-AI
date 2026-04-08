import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studiesTable = pgTable("studies", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  modality: text("modality").notNull(),
  bodyPart: text("body_part").notNull(),
  studyDate: text("study_date").notNull(),
  status: text("status").notNull().default("pending"),
  imageUrl: text("image_url"),
  clinicalHistory: text("clinical_history"),
  aiFindings: text("ai_findings"),
  aiInterpretation: text("ai_interpretation"),
  aiConfidenceScore: real("ai_confidence_score"),
  urgencyLevel: text("urgency_level").notNull().default("routine"),
  radiologistId: integer("radiologist_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStudySchema = createInsertSchema(studiesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudy = z.infer<typeof insertStudySchema>;
export type Study = typeof studiesTable.$inferSelect;
