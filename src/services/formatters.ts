import type { PositionDetail, PositionListItem, CandidateResponse, InterviewSummary, InterviewResult } from "../types.js";

export function formatPositionList(positions: PositionListItem[]): string {
  if (!positions.length) {
    return "No positions found.";
  }

  const lines: string[] = [`## Positions (${positions.length})\n`];
  for (const p of positions) {
    lines.push(`- **${p.name}**`);
    lines.push(`  - ID: \`${p.id}\``);
    lines.push(`  - External ID: \`${p.company_position_uuid}\``);
    lines.push(`  - Status: **${p.status}**`);
  }

  return lines.join("\n");
}

export function formatPosition(p: PositionDetail): string {
  const lines: string[] = [
    `## Position: ${p.name}`,
    `- **ID**: ${p.id}`,
    `- **External ID**: ${p.company_position_uuid}`,
    `- **Status**: ${p.status}`,
  ];

  if (p.evaluation_criteria?.length) {
    lines.push(`\n### Evaluation Criteria`);
    for (const criterion of p.evaluation_criteria) {
      if (typeof criterion === "string") {
        // Pre-augmentation: just labels
        lines.push(`- ${criterion}`);
      } else if (criterion && typeof criterion === "object") {
        // Post-augmentation: full objects — extract fields explicitly
        const title = criterion.title ?? "Untitled";
        const category = criterion.category ?? "";
        lines.push(`\n**${title}**${category ? ` (${category})` : ""}`);
        if (criterion.definition) {
          lines.push(`> ${criterion.definition}`);
        }
        if (Array.isArray(criterion.levels)) {
          for (const lvl of criterion.levels) {
            lines.push(`  - Level ${lvl.level}: ${lvl.description}`);
          }
        }
        if (Array.isArray(criterion.question_examples)) {
          lines.push(`  - Example questions: ${criterion.question_examples.join(" / ")}`);
        }
      } else {
        // Fallback: coerce unknown shape safely
        lines.push(`- ${String(criterion)}`);
      }
    }
  }

  if (p.extract_data?.length) {
    lines.push(`- **Extract Data Fields**:`);
    for (const f of p.extract_data) {
      lines.push(`  - \`${f.key}\`: ${f.description}`);
    }
  }

  if (p.interview_prompt_persona_role) {
    lines.push(`- **Persona Role**: ${p.interview_prompt_persona_role}`);
  }

  return lines.join("\n");
}

export function formatCandidate(c: CandidateResponse): string {
  const lines: string[] = [
    `## Candidate: ${c.first_name} ${c.last_name}`,
    `- **ID**: ${c.id}`,
    `- **External ID**: ${c.company_candidate_uuid}`,
    `- **Created**: ${c.created_at}`,
  ];

  if (c.interviews?.length) {
    lines.push(`\n### Interviews (${c.interviews.length})`);
    for (const iv of c.interviews) {
      lines.push(formatInterview(iv));
    }
  }

  return lines.join("\n");
}

export function formatInterview(iv: InterviewSummary): string {
  const lines: string[] = [
    `- **Position**: ${iv.company_position_uuid ?? iv.position_id}`,
    `  - Status: **${iv.status}**`,
  ];

  if (iv.interview_url) {
    lines.push(`  - Interview URL: ${iv.interview_url}`);
  }

  if (iv.error_detail) {
    const errorText = typeof iv.error_detail === "object"
      ? JSON.stringify(iv.error_detail)
      : iv.error_detail;
    lines.push(`  - Error: ${errorText}`);
  }

  if (iv.result) {
    lines.push(`  - Result: available (use JSON format for full data)`);
  }

  return lines.join("\n");
}

export function formatCandidateList(candidates: CandidateResponse[]): string {
  if (!candidates.length) {
    return "No candidates found.";
  }

  return candidates.map(formatCandidate).join("\n\n---\n\n");
}

export function formatInterviewResults(
  candidate: CandidateResponse,
  result: InterviewResult,
  positionLabel: string
): string {
  const lines: string[] = [
    `## Interview Results: ${candidate.first_name} ${candidate.last_name}`,
    `**Position**: ${positionLabel}`,
    `**Duration**: ${Math.round(result.duration / 60)} min`,
  ];

  if (result.video_url) {
    lines.push(`**Video**: ${result.video_url}`);
  }

  // Evaluation scores
  if (result.evaluation_parsed?.length) {
    lines.push(`\n### Skill Scores`);
    for (const item of result.evaluation_parsed) {
      const bar = renderBar(item.level, item.max_level);
      lines.push(`\n**${item.title}** (${item.type}) — ${item.level}/${item.max_level} ${bar}`);
      if (item.reason) {
        lines.push(`> ${item.reason}`);
      }
    }
  }

  // Extracted data
  if (result.extracted_data?.length) {
    lines.push(`\n### Extracted Data`);
    for (const field of result.extracted_data) {
      const value = typeof field.captured === "object"
        ? JSON.stringify(field.captured)
        : String(field.captured ?? "—");
      lines.push(`- **${field.key}**: ${value}`);
    }
  }

  // Summary evaluation
  if (result.evaluation) {
    lines.push(`\n### AI Summary`);
    lines.push(result.evaluation);
  }

  return lines.join("\n");
}

function renderBar(level: number, max: number): string {
  const filled = Math.round((level / max) * 10);
  return "█".repeat(filled) + "░".repeat(10 - filled);
}

