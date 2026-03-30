# HireVoice MCP Server

MCP (Model Context Protocol) server for the [HireVoice](https://hirevoice.com) AI interviewing platform. Lets any MCP-compatible client (Claude Desktop, Claude Code, etc.) create positions, submit candidates, and track interview results via natural language.

## Tools

| Tool | Description |
|------|-------------|
| `hirevoice_create_position` | Create a job position with evaluation criteria and interview config |
| `hirevoice_get_position` | Check position details and augmentation status |
| `hirevoice_create_candidate` | Submit a candidate (with CV) for an AI interview |
| `hirevoice_get_candidate` | Get candidate details, interview status, and interview URL |
| `hirevoice_list_candidates` | List candidates with optional filters |

> **Note:** `hirevoice_list_positions` discovers positions by scanning all candidates — positions with no candidates yet will not appear. Use `hirevoice_get_position` with a known position ID to retrieve a position that has no candidates.
| `hirevoice_get_interview_results` | Get full evaluation results: skill scores, extracted data, AI summary, transcript, video URL |

## Setup

### 1. Get your API key

Create an API key in the [HireVoice Dashboard](https://dashboard.hirevoice.dev/en/sign-in) under **Integrations**.

### 2. Install and build

```bash
cd hirevoice-mcp-server
npm install
npm run build
```

### 3. Configure environment

```bash
export HIREVOICE_API_KEY="your-api-key-here"
```

### 4. Run

**stdio (for Claude Desktop / Claude Code):**
```bash
npm start
```

**HTTP (for remote/multi-client):**
```bash
TRANSPORT=http PORT=3000 npm start
```

## Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "hirevoice": {
      "command": "node",
      "args": ["/path/to/hirevoice-mcp-server/dist/index.js"],
      "env": {
        "HIREVOICE_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

## Example User Flows

### 1. Set up a new role and start interviewing

> "Create a Senior Backend Engineer position for remote work. Here's the job description: [JD text]. Use Python and system design as the main evaluation criteria."

> "Is the Senior Backend Engineer position ready yet?"

> "Submit John Doe as a candidate for Senior Backend Engineer. His CV is at https://example.com/cv/john-doe.pdf. Use candidate ID `ext-john-doe-001`."

> "What's the interview status for John Doe? Send me his interview link."

---

### 2. Review completed interviews

> "Get the interview results for candidate `ext-john-doe-001`."

> "Show me the full evaluation for John Doe, including the transcript."

> "List all candidates who interviewed for the Senior Backend Engineer role and show me their scores."

---

### 3. Bulk candidate intake

> "I have 3 candidates to submit for the Product Manager role (position ID: `pos_abc123`):
> - Alice Smith, CV: https://example.com/cv/alice.pdf, ID: ext-alice-001
> - Bob Lee, CV: https://example.com/cv/bob.pdf, ID: ext-bob-001
> - Carol Wu, CV: https://example.com/cv/carol.pdf, ID: ext-carol-001"

> "Check the interview status for all three candidates."

---

### 4. Audit existing positions and results

> "List all positions we have set up."

> "Show me all candidates who have completed interviews in the last batch."

> "Get the full results for every completed interview on the Data Analyst position."

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `HIREVOICE_API_KEY` | Yes | — | API key from HireVoice Dashboard |
| `HIREVOICE_API_URL` | No | `https://api.hirevoice.dev/api` | API base URL |
| `TRANSPORT` | No | `stdio` | Transport: `stdio` or `http` |
| `PORT` | No | `3000` | HTTP port (when TRANSPORT=http) |
