import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const reportsTable = pgTable("reports", {
  id: serial("id").primaryKey(),
  studyId: integer("study_id").notNull(),
  patientId: integer("patient_id").notNull(),
  status: text("status").notNull().default("draft"),
  findings: text("findings").notNull(),
  interpretation: text("interpretation").notNull(),
  recommendations: text("recommendations").notNull(),
  impressions: text("impressions"),
  aiGenerated: boolean("ai_generated").notNull().default(false),
  radiologistNotes: text("radiologist_notes"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;
