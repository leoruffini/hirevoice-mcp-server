import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CreatePositionSchema, GetPositionSchema, ListPositionsSchema } from "../schemas/index.js";
import { apiRequest } from "../services/api-client.js";
import { formatPosition, formatPositionList } from "../services/formatters.js";
import type { PositionResponse, PositionDetail, PositionListItem, PaginatedResponse, CandidateResponse, CreatePositionRequest } from "../types.js";

export function registerPositionTools(server: McpServer): void {

  // ── List Positions ──────────────────────────────────────────────
  server.registerTool(
    "hirevoice_list_positions",
    {
      title: "List HireVoice Positions",
      description: `List all known interview positions for your company.

Use this to find a position by name, check augmentation statuses, or get position IDs for other operations. This is the recommended first step when a user refers to a position by name.

Note: Discovers positions by scanning candidates' interviews, then fetches full details for each. Positions with zero candidates will not appear.

Returns: List of positions with name, ID, external ID, and augmentation status.`,
      inputSchema: ListPositionsSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params) => {
      // Step 1: List all candidates to discover position IDs
      const candidatesResponse = await apiRequest<PaginatedResponse<CandidateResponse>>({
        method: "GET",
        path: "/candidates",
      });

      // Step 2: Extract unique position IDs from interviews
      const positionIds = new Set<string>();
      for (const candidate of candidatesResponse.items) {
        for (const interview of candidate.interviews ?? []) {
          if (interview.position_id) {
            positionIds.add(interview.position_id);
          }
        }
      }

      if (positionIds.size === 0) {
        return {
          content: [{ type: "text", text: "No positions found. Positions only appear here once they have at least one candidate." }],
        };
      }

      // Step 3: Fetch full details for each position
      const positions: PositionListItem[] = [];
      const errors: string[] = [];

      await Promise.all(
        [...positionIds].map(async (id) => {
          try {
            const detail = await apiRequest<PositionDetail>({
              method: "GET",
              path: `/positions/${id}`,
            });
            positions.push({
              id: detail.id,
              name: detail.name,
              company_position_uuid: detail.company_position_uuid,
              status: detail.status,
            });
          } catch {
            errors.push(id);
          }
        })
      );

      // Sort alphabetically by name
      positions.sort((a, b) => a.name.localeCompare(b.name));

      if (params.response_format === "json") {
        return {
          content: [{ type: "text", text: JSON.stringify(positions, null, 2) }],
        };
      }

      let text = formatPositionList(positions);
      if (errors.length) {
        text += `\n\n_Could not fetch details for ${errors.length} position(s)._`;
      }

      return {
        content: [{ type: "text", text }],
      };
    }
  );

  // ── Create Position ──────────────────────────────────────────────
  server.registerTool(
    "hirevoice_create_position",
    {
      title: "Create HireVoice Position",
      description: `Create a new interview position in HireVoice.

This sets up a job role for AI-powered interviewing. After creation, HireVoice runs async "augmentation" to generate interview questions and evaluation criteria from the job description. Candidates can be added immediately — their interviews will queue until augmentation completes.

Args:
  - name (string): Position title
  - job_description (string): Full job description
  - company_position_uuid (string): Your unique external position ID
  - location (string?): Location label
  - job_mode (string?): 'remote' | 'hybrid' | 'onsite' | 'unspecified'
  - language (string?): Interview language code (default: 'en')
  - duration (number?): Interview length in minutes (5-120)
  - challenge_level (number?): Difficulty 1-10
  - depth_level (number?): Follow-up depth 1-10
  - evaluation_criteria (string[]?): Custom eval labels
  - extract_data (array?): Fields to extract from conversation
  - interview_channel (string?): Channel (default: 'chat:google_meet')
  - assistant_provider (string?): Voice provider (default: 'elevenlabs')

Returns: Position ID, name, description, and external ID.

Error: 409 if company_position_uuid already exists.`,
      inputSchema: CreatePositionSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params) => {
      const { response_format, ...body } = params;

      // Strip undefined optional fields
      const cleanBody: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(body)) {
        if (v !== undefined) cleanBody[k] = v;
      }

      const result = await apiRequest<PositionResponse>({
        method: "POST",
        path: "/positions",
        body: cleanBody,
      });

      if (response_format === "json") {
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      return {
        content: [{
          type: "text",
          text: [
            `Position created successfully.`,
            `- **ID**: ${result.id}`,
            `- **Name**: ${result.name}`,
            `- **External ID**: ${result.company_position_uuid}`,
            ``,
            `Augmentation is running async. Use \`hirevoice_get_position\` to check status.`,
          ].join("\n"),
        }],
      };
    }
  );

  // ── Get Position ─────────────────────────────────────────────────
  server.registerTool(
    "hirevoice_get_position",
    {
      title: "Get HireVoice Position",
      description: `Retrieve position details including augmentation status, evaluation criteria, and interview configuration.

Use this to check whether a position is ready for interviews (status = 'done') or still processing.

Args:
  - position_id (string): HireVoice position UUID

Returns: Full position details including status, criteria, extract_data fields, and prompt configuration.`,
      inputSchema: GetPositionSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params) => {
      const result = await apiRequest<PositionDetail>({
        method: "GET",
        path: `/positions/${params.position_id}`,
      });

      if (params.response_format === "json") {
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      return {
        content: [{ type: "text", text: formatPosition(result) }],
      };
    }
  );
}
