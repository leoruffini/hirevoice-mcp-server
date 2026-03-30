import { API_BASE_URL, INTEGRATION_PATH } from "../constants.js";

const apiKey = process.env.HIREVOICE_API_KEY || "";

interface RequestOptions {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  queryParams?: Record<string, string | undefined>;
}

export async function apiRequest<T>(opts: RequestOptions): Promise<T> {
  if (!apiKey) {
    throw new Error(
      "HIREVOICE_API_KEY environment variable is not set. " +
      "Create an API key in the HireVoice Dashboard under Integrations."
    );
  }

  const url = new URL(`${API_BASE_URL}${INTEGRATION_PATH}${opts.path}`);

  if (opts.queryParams) {
    for (const [key, value] of Object.entries(opts.queryParams)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    }
  }

  const headers: Record<string, string> = {
    "X-API-Key": apiKey,
    "Accept": "application/json",
  };

  if (opts.body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url.toString(), {
    method: opts.method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (!response.ok) {
    let errorMessage: string;
    try {
      const errorBody = await response.json() as { detail?: string; code?: string };
      errorMessage = errorBody.detail || `HTTP ${response.status}`;
      if (errorBody.code) {
        errorMessage += ` (code: ${errorBody.code})`;
      }
    } catch {
      errorMessage = `HTTP ${response.status} ${response.statusText}`;
    }

    const hint = getErrorHint(response.status);
    throw new Error(`HireVoice API error: ${errorMessage}${hint}`);
  }

  return response.json() as Promise<T>;
}

function getErrorHint(status: number): string {
  switch (status) {
    case 400:
      return ". Check that all required fields are provided and valid.";
    case 401:
      return ". Verify your HIREVOICE_API_KEY is active and not expired.";
    case 404:
      return ". The requested resource was not found — check the ID is correct and belongs to your company.";
    case 409:
      return ". A resource with this external identifier already exists. Use a unique company_position_uuid or company_candidate_uuid.";
    case 422:
      return ". Request validation failed — check parameter types and constraints.";
    default:
      return "";
  }
}
