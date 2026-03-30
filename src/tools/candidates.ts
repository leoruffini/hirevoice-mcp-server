import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CreateCandidateSchema, GetCandidateSchema, ListCandidatesSchema } from "../schemas/index.js";
import { apiRequest } from "../services/api-client.js";
import { formatCandidate, formatCandidateList } from "../services/formatters.js";
import type { CandidateResponse, PaginatedResponse } from "../types.js";

export function registerCandidateTools(server: McpServer): void {

  // ── Create Candidate ─────────────────────────────────────────────
  server.registerTool(
    "hirevoice_create_candidate",
    {
      title: "Create HireVoice Candidate",
      description: `Create a candidate and schedule an AI interview for a specific position.

The candidate's CV is downloaded from cv_url (must be a publicly accessible PDF). An interview is automatically created and queued. If the position augmentation is still running, the interview stays queued until ready.

You must provide exactly ONE position selector: either position_id (HireVoice UUID) or company_position_uuid (your external ID). Providing both or neither returns 400.

Args:
  - company_candidate_uuid (string): Your unique external candidate ID
  - first_name (string): Candidate first name
  - last_name (string): Candidate last name
  - cv_url (string): Public URL to downloadable PDF CV
  - position_id (string?): HireVoice position UUID
  - company_position_uuid (string?): Your external position ID

Returns: Candidate details with interview status and URL (when ready).

Error: 409 if company_candidate_uuid already exists.`,
      inputSchema: CreateCandidateSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params) => {
      const hasPositionId = !!params.position_id;
      const hasExtUuid = !!params.company_position_uuid;
      if (!(hasPositionId || hasExtUuid) || (hasPositionId && hasExtUuid)) {
        return {
          content: [{ type: "text" as const, text: "Provide exactly one of position_id or company_position_uuid, not both and not neither." }],
          isError: true,
        };
      }

      const { response_format, ...body } = params;

      const cleanBody: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(body)) {
        if (v !== undefined) cleanBody[k] = v;
      }

      const result = await apiRequest<CandidateResponse>({
        method: "POST",
        path: "/candidates",
        body: cleanBody,
      });

      if (response_format === "json") {
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      return {
        content: [{ type: "text", text: formatCandidate(result) }],
      };
    }
  );

  // ── Get Candidate ────────────────────────────────────────────────
  server.registerTool(
    "hirevoice_get_candidate",
    {
      title: "Get HireVoice Candidate",
      description: `Retrieve a candidate's details, interview status, results, and interview URL.

Use this to check interview progress, get the interview link to share with the candidate, or retrieve completed evaluation results.

Args:
  - candidate_id (string): HireVoice candidate UUID
  - position_id (string?): Optional filter by position UUID
  - company_position_uuid (string?): Optional filter by external position ID

Returns: Candidate identity, interview lifecycle status, interview URL, and evaluation results (when completed).`,
      inputSchema: GetCandidateSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params) => {
      const result = await apiRequest<CandidateResponse>({
        method: "GET",
        path: `/candidates/${params.candidate_id}`,
        queryParams: {
          position_id: params.position_id,
          company_position_uuid: params.company_position_uuid,
        },
      });

      if (params.response_format === "json") {
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      return {
        content: [{ type: "text", text: formatCandidate(result) }],
      };
    }
  );

  // ── List Candidates ──────────────────────────────────────────────
  server.registerTool(
    "hirevoice_list_candidates",
    {
      title: "List HireVoice Candidates",
      description: `List candidates with optional filters. Returns all interviews per candidate.

Useful for checking interview progress across candidates for a position, or finding a candidate by external ID.

Args:
  - company_candidate_uuid (string?): Filter by your external candidate ID
  - position_id (string?): Filter by HireVoice position UUID
  - company_position_uuid (string?): Filter by your external position ID

Returns: List of candidates with interview statuses and results.`,
      inputSchema: ListCandidatesSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params) => {
      const response = await apiRequest<PaginatedResponse<CandidateResponse>>({
        method: "GET",
        path: "/candidates",
        queryParams: {
          company_candidate_uuid: params.company_candidate_uuid,
          position_id: params.position_id,
          company_position_uuid: params.company_position_uuid,
        },
      });

      const candidates = response.items;

      if (params.response_format === "json") {
        // Strip transcripts and full evaluations from list view to keep response manageable
        const summary = candidates.map((c) => ({
          ...c,
          interviews: c.interviews?.map((iv) => ({
            ...iv,
            result: iv.result
              ? {
                  evaluation_parsed: iv.result.evaluation_parsed,
                  extracted_data: iv.result.extracted_data,
                  duration: iv.result.duration,
                  video_url: iv.result.video_url,
                }
              : null,
          })),
        }));
        return {
          content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
        };
      }

      return {
        content: [{ type: "text", text: formatCandidateList(candidates) }],
      };
    }
  );
}
