import { z } from "zod";

// ─── Shared ───

export const ResponseFormatSchema = z
  .enum(["markdown", "json"])
  .default("markdown")
  .describe("Output format: 'markdown' for human-readable or 'json' for raw API data");

export const ExtractDataFieldSchema = z.object({
  key: z.string().min(1).describe("Unique key name for the data to extract (e.g. 'salary_expectation')"),
  description: z.string().min(1).describe("Description of what to extract (e.g. 'Expected salary amount and currency')"),
});

// ─── Create Position ───

export const CreatePositionSchema = z.object({
  name: z.string().min(1).max(500).describe("Position title (e.g. 'Senior Backend Engineer')"),
  job_description: z.string().min(1).describe("Full job description text"),
  company_position_uuid: z.string().min(1).max(200).describe("Your external position identifier — must be unique per company"),
  location: z.string().optional().describe("Position location (e.g. 'Barcelona', 'Remote')"),
  job_mode: z.string().optional().describe("Job mode: 'remote', 'hybrid', 'onsite', or 'unspecified'"),
  language: z.string().optional().describe("Interview language code (default: 'en'). Supports 20+ languages."),
  duration: z.number().int().min(5).max(120).optional().describe("Interview duration in minutes (default: ~20)"),
  challenge_level: z.number().int().min(1).max(10).optional().describe("Interview difficulty 1-10 (default: auto)"),
  depth_level: z.number().int().min(1).max(10).optional().describe("Depth of follow-up probing 1-10 (default: auto)"),
  evaluation_criteria: z.array(z.string()).optional().describe("Custom evaluation criteria labels (e.g. ['System design', 'Communication'])"),
  extract_data: z.array(ExtractDataFieldSchema).optional().describe("Custom fields to extract from the interview conversation"),
  interview_channel: z.string().optional().describe("Interview channel (default: 'chat:google_meet')"),
  assistant_provider: z.string().optional().describe("Voice provider (default: 'elevenlabs')"),
  response_format: ResponseFormatSchema,
}).strict();

// ─── List Positions ───

export const ListPositionsSchema = z.object({
  response_format: ResponseFormatSchema,
}).strict();

// ─── Get Position ───

export const GetPositionSchema = z.object({
  position_id: z.string().uuid().describe("HireVoice position UUID"),
  response_format: ResponseFormatSchema,
}).strict();

// ─── Create Candidate ───

export const CreateCandidateSchema = z.object({
  company_candidate_uuid: z.string().min(1).max(200).describe("Your external candidate identifier — must be unique per company"),
  first_name: z.string().min(1).describe("Candidate first name"),
  last_name: z.string().min(1).describe("Candidate last name"),
  cv_url: z.string().url().describe("Public URL to the candidate's CV (must be a downloadable PDF)"),
  position_id: z.string().uuid().optional().describe("HireVoice position UUID (provide this OR company_position_uuid, not both)"),
  company_position_uuid: z.string().optional().describe("Your external position identifier (provide this OR position_id, not both)"),
  response_format: ResponseFormatSchema,
}).strict();

// ─── Get Candidate ───

export const GetCandidateSchema = z.object({
  candidate_id: z.string().uuid().describe("HireVoice candidate UUID"),
  position_id: z.string().uuid().optional().describe("Optional filter: HireVoice position UUID"),
  company_position_uuid: z.string().optional().describe("Optional filter: your external position identifier"),
  response_format: ResponseFormatSchema,
}).strict();

// ─── List Candidates ───

export const ListCandidatesSchema = z.object({
  company_candidate_uuid: z.string().optional().describe("Filter by your external candidate identifier"),
  position_id: z.string().uuid().optional().describe("Filter by HireVoice position UUID"),
  company_position_uuid: z.string().optional().describe("Filter by your external position identifier"),
  response_format: ResponseFormatSchema,
}).strict();

// ─── Get Interview Results ───

export const GetInterviewResultsSchema = z.object({
  candidate_id: z.string().uuid().describe("HireVoice candidate UUID"),
  position_id: z.string().uuid().optional().describe("HireVoice position UUID — required if candidate has interviews for multiple positions"),
  company_position_uuid: z.string().optional().describe("Your external position ID — alternative to position_id"),
  include_transcript: z.boolean().default(false).describe("Include the full interview transcript in the output (can be long)"),
  response_format: ResponseFormatSchema,
}).strict();
