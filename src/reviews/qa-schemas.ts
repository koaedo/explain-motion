import { z } from "zod";

export const QASeveritySchema = z.enum(["Critical", "High", "Medium", "Low"]);
export type QASeverity = z.infer<typeof QASeveritySchema>;

export const QAIssueSchema = z.object({
  severity: QASeveritySchema,
  timestamp: z.string(), // e.g. "00:15", "00:38"
  issue: z.string(),
  impact: z.string(), // 왜 설명을 방해하는지
  fix: z.string()     // 구체적인 수정 방법
});

export type QAIssue = z.infer<typeof QAIssueSchema>;

export const QACriterionEvaluationSchema = z.object({
  criterionNumber: z.number().min(1).max(10),
  name: z.string(),
  passed: z.boolean(),
  score: z.number().min(0).max(10),
  analysis: z.string()
});

export type QACriterionEvaluation = z.infer<typeof QACriterionEvaluationSchema>;

export const QAExecutionMetadataSchema = z.object({
  reviewerModel: z.string().default("gemini-3.1-pro-high"),
  total1SecFrames: z.number(),
  totalTransitionFrames: z.number(),
  totalPrimitiveFrames: z.number(),
  totalFramesAudited: z.number(),
  narrationProvided: z.boolean().default(true),
  subtitlesProvided: z.boolean().default(true),
  sceneJsonProvided: z.boolean().default(true),
  reviewAttempt: z.number().default(1)
});

export type QAExecutionMetadata = z.infer<typeof QAExecutionMetadataSchema>;

export const FinalVideoQAReportSchema = z.object({
  gate: z.literal("FINAL_VIDEO_QA_GATE"),
  model: z.string().default("gemini-3.1-pro-high"),
  status: z.enum(["PASS", "FIX_REQUIRED", "FAIL"]),
  totalScore: z.number().min(0).max(100),
  summary: z.string(),
  executionMetadata: QAExecutionMetadataSchema,
  evaluations: z.array(QACriterionEvaluationSchema),
  issues: z.array(QAIssueSchema),
  timestamp: z.string().default(() => new Date().toISOString()),
  iteration: z.number().default(1)
});

export type FinalVideoQAReport = z.infer<typeof FinalVideoQAReportSchema>;
