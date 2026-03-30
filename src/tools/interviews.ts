import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { GetInterviewResultsSchema } from "../schemas/index.js";
import { apiRequest } from "../services/api-client.js";
import { formatInterviewResults } from "../services/formatters.js";
import type { CandidateResponse, InterviewResult } from "../types.js";

export function registerInterviewTools(server: McpServer): void {

  server.registerTool(
    "hirevoice_get_interview_results",
    {
      title: "Get HireVoice Interview Results",
      description: `Retrieve the full evaluation results of a completed AI interview.

Returns skill scores with explanations, extracted candidate data (salary expectations, availability, etc.), the AI summary, video URL, duration, and optionally the full transcript.

The interview must have status 'completed' for results to be available. If not completed yet, returns the current status instead.

Args:
  - candidate_id (string): HireVoice candidate UUID
  - position_id (string?): Filter by position UUID (needed if candidate has multiple interviews)
  - company_position_uuid (string?): Alternative position filter using your external ID
  - include_transcript (boolean): Include full transcript text (default: false, can be very long)

Returns:
  Markdown: Formatted report with skill scores (visual bars), extracted data, and AI summary.
  JSON: Full result object with evaluation_parsed array, extracted_data, transcript, video_url, duration.

  evaluation_parsed items have: type ('hard-skill'|'soft-skill'), title, level, max_level, reason.
  extracted_data items have: key, captured (the value extracted from conversation).`,
      inputSchema: GetInterviewResultsSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params) => {
      const candidate = await apiRequest<CandidateResponse>({
        method: "GET",
        path: `/candidates/${params.candidate_id}`,
        queryParams: {
          position_id: params.position_id,
          company_position_uuid: params.company_position_uuid,
        },
      });

      // Find the matching interview
      let interviews = candidate.interviews || [];

      if (params.position_id) {
        interviews = interviews.filter((iv) => iv.position_id === params.position_id);
      }
      if (params.company_position_uuid) {
        interviews = interviews.filter((iv) => iv.company_position_uuid === params.company_position_uuid);
      }

      if (interviews.length === 0) {
        return {
          content: [{
            type: "text",
            text: "No interview found for this candidate/position combination. Check the candidate_id and position filter.",
          }],
        };
      }

      if (interviews.length > 1 && !params.position_id && !params.company_position_uuid) {
        const positions = interviews.map((iv) =>
          `- ${iv.company_position_uuid} (${iv.position_id}) — status: ${iv.status}`
        ).join("\n");
        return {
          content: [{
            type: "text",
            text: `This candidate has ${interviews.length} interviews. Specify position_id or company_position_uuid to select one:\n\n${positions}`,
          }],
        };
      }

      const interview = interviews[0];

      if (interview.status !== "completed") {
        return {
          content: [{
            type: "text",
            text: `Interview is not completed yet. Current status: **${interview.status}**.\n\nResults are only available when status = 'completed'.${
              interview.interview_url ? `\n\nInterview URL: ${interview.interview_url}` : ""
            }`,
          }],
        };
      }

      const result = interview.result as InterviewResult | null;

      if (!result) {
        return {
          content: [{
            type: "text",
            text: "Interview status is 'completed' but no result data is available yet. Try again in a moment.",
          }],
        };
      }

      // JSON format — return everything
      if (params.response_format === "json") {
        const output = { ...result } as Record<string, unknown>;
        if (!params.include_transcript) {
          delete output.transcript;
          (output as Record<string, unknown>)._note = "Transcript omitted. Set include_transcript=true to include it.";
        }
        return {
          content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        };
      }

      // Markdown format
      const positionLabel = interview.company_position_uuid || interview.position_id;
      let text = formatInterviewResults(candidate, result, positionLabel);

      if (params.include_transcript && result.transcript) {
        text += `\n\n### Transcript\n\n${result.transcript}`;
      }

      return {
        content: [{ type: "text", text }],
      };
    }
  );
}
