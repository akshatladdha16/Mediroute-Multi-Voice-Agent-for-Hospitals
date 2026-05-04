// Ringg AI REST API client wrapper

const RINGG_BASE_URL =
  process.env.RINGG_BASE_URL ?? "https://prod-api.ringg.ai/ca/api/v0";
const RINGG_API_KEY = process.env.RINGG_API_KEY ?? "";

interface RinggRequestInit extends Omit<RequestInit, "body"> {
  body?: object;
}

async function ringgFetch<T>(
  path: string,
  options: RinggRequestInit = {}
): Promise<T> {
  const { body, ...rest } = options;
  const res = await fetch(`${RINGG_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": RINGG_API_KEY,
      ...rest.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Ringg API error ${res.status}: ${errorText}`);
  }

  return res.json() as Promise<T>;
}

// ── Agent CRUD ─────────────────────────────────────────────────────────────

export interface RinggAgentPayload {
  agent_name: string;
  agent_type: "inbound" | "outbound" | "outbound_inbound";
  intro_message: string;
  introduction_and_objective: string;
  task: string;
  response_guidelines: string;
  primary_language: string;
  secondary_language?: string;
  voice_id: string;
  custom_variables?: string[];
  faq?: string;
  sample_conversations?: string;
  knowledge_base_ids?: string[];
}

export interface RinggCreateAgentResponse {
  success: boolean;
  data: { id: string; version: string; created_at: string };
  message: string;
}

export interface RinggAgent extends Partial<RinggAgentPayload> {
  agent_id: string;
  created_at: string;
  updated_at: string;
}

export interface OutboundCallPayload {
  name: string;
  mobile_number: string;
  agent_id: string;
  from_number_id: string;
  custom_args_values?: Record<string, string>;
  parent_call_id?: string;
}

export interface OutboundCallResponse {
  status: string;
  data?: { call_id: string; call_status: string };
  message?: string;
}

export interface RinggPhoneNumber {
  id: string;
  number: string;
  display_name?: string;
  is_test_number?: boolean;
}

export const ringgClient = {
  createAgent: (payload: RinggAgentPayload) =>
    ringgFetch<RinggCreateAgentResponse>("/public/agent", { method: "POST", body: payload }),

  getAgent: (agentId: string) =>
    ringgFetch<RinggAgent>(`/public/agent/${agentId}`),

  updateAgent: (agentId: string, payload: Partial<RinggAgentPayload>) =>
    ringgFetch<RinggAgent>(`/public/agent/${agentId}`, {
      method: "PATCH",
      body: payload,
    }),

  listAgents: () => ringgFetch<RinggAgent[]>("/public/agent"),

  deleteAgent: (agentId: string) =>
    ringgFetch<void>(`/public/agent/${agentId}`, { method: "DELETE" }),

  // ── Knowledge Base ────────────────────────────────────────────────────

  createKnowledgeBase: (name: string, agentId: string) =>
    ringgFetch<{ kb_id: string; name: string }>("/public/knowledge-base", {
      method: "POST",
      body: { name, agent_id: agentId },
    }),

  uploadKbDocument: (kbId: string, content: string, filename: string) =>
    ringgFetch(`/public/knowledge-base/${kbId}/document`, {
      method: "POST",
      body: { content, filename },
    }),

  // ── Outbound Calls ────────────────────────────────────────────────────

  outboundCall: (payload: OutboundCallPayload) =>
    ringgFetch<OutboundCallResponse>("/calling/outbound/individual", {
      method: "POST",
      body: payload,
    }),

  getPhoneNumbers: () =>
    ringgFetch<{ workspace_numbers: RinggPhoneNumber[] }>("/workspace/numbers"),

  // ── Analytics ─────────────────────────────────────────────────────────

  getAnalytics: (from: string, to: string) =>
    ringgFetch<{ data: object[] }>(
      `/public/analytics?from=${from}&to=${to}`
    ),
};
