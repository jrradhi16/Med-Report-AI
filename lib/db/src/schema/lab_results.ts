import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const labResultsTable = pgTable("lab_results", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  testName: text("test_name").notNull(),
  testDate: text("test_date").notNull(),
  status: text("status").notNull().default("pending"),
  rawResults: text("raw_results").notNull(),
  aiSummary: text("ai_summary"),
  aiInterpretation: text("ai_interpretation"),
  abnormalFlags: text("abnormal_flags"),
  criticalValues: boolean("critical_values").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLabResultSchema = createInsertSchema(labResultsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLabResult = z.infer<typeof insertLabResultSchema>;
export type LabResult = typeof labResultsTable.$inferSelect;
