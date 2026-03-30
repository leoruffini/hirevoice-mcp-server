// ─── Position Types ───

export interface CreatePositionRequest {
  name: string;
  job_description: string;
  company_position_uuid: string;
  location?: string | null;
  job_mode?: string | null;
  language?: string | null;
  duration?: number | null;
  challenge_level?: number | null;
  depth_level?: number | null;
  evaluation_criteria?: string[];
  extract_data?: ExtractDataField[];
  interview_channel?: string;
  assistant_provider?: string;
}

export interface ExtractDataField {
  key: string;
  description: string;
}

export interface PositionResponse {
  id: string;
  name: string;
  job_description: string;
  company_position_uuid: string;
}

export interface PositionListItem {
  id: string;
  name: string;
  company_position_uuid: string;
  status: PositionStatus;
}

export interface PositionDetail extends PositionResponse {
  evaluation_criteria: (string | EvaluationCriterion)[];
  extract_data: ExtractDataField[];
  applied_extract_data: Record<string, unknown> | null;
  interview_prompt_persona_role: string | null;
  interview_prompt_first_message: string | null;
  status_detail: Record<string, unknown>;
  status: PositionStatus;
}

export interface EvaluationCriterion {
  category: string;
  title: string;
  definition: string;
  levels: { level: number; description: string }[];
  question_examples: string[];
}

export type PositionStatus = "idle" | "processing" | "done" | "error";

// ─── Candidate Types ───

export interface CreateCandidateRequest {
  company_candidate_uuid: string;
  first_name: string;
  last_name: string;
  cv_url: string;
  position_id?: string;
  company_position_uuid?: string;
}

export interface CandidateResponse {
  id: string;
  company_candidate_uuid: string;
  first_name: string;
  last_name: string;
  created_at: string;
  interviews: InterviewSummary[];
}

export interface InterviewSummary {
  position_id: string;
  company_position_uuid: string;
  status: InterviewStatus;
  interview_url: string | null;
  result: InterviewResult | null;
  context: Record<string, unknown>;
  error_detail: string | Record<string, unknown> | null;
  status_detail: Record<string, unknown>;
}

export interface InterviewResult {
  evaluation: string;
  evaluation_parsed: EvaluationItem[];
  transcript: string;
  duration: number;
  video_url: string | null;
  extracted_data: ExtractedDataItem[];
}

export interface EvaluationItem {
  type: "hard-skill" | "soft-skill" | string;
  title: string;
  level: number;
  max_level: number;
  reason: string;
}

export interface ExtractedDataItem {
  key: string;
  captured: unknown;
}

export type InterviewStatus =
  | "queued"
  | "processing"
  | "preprocessing"
  | "ready"
  | "postprocessing"
  | "completed"
  | "error";

// ─── Paginated Response ───

export interface PaginatedResponse<T> {
  items: T[];
}

// ─── API Error ───

export interface ApiError {
  detail: string;
  code?: string;
}
