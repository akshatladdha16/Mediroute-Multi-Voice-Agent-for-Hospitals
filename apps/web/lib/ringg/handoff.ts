// MediRoute Routing State Machine
// Manages the call flow: Reception → Department → Reception

import type { DepartmentKey } from "./agents";
import { AGENT_DEFINITIONS } from "./agents";

export type RoutingState =
  | "idle"
  | "reception"
  | "routing"
  | "in_department"
  | "returning"
  | "completed";

export interface SessionContext {
  session_id: string;
  patient_name?: string;
  mobile_number?: string;
  visit_reason?: string;
  routing_history: DepartmentKey[];
  resolved_topics: string[];
  pending_topics: string[];
  call_started_at: string;
  language: string;
  current_state: RoutingState;
  current_department?: DepartmentKey;
}

export function createSessionContext(overrides?: Partial<SessionContext>): SessionContext {
  return {
    session_id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    routing_history: [],
    resolved_topics: [],
    pending_topics: [],
    call_started_at: new Date().toISOString(),
    language: "en-IN",
    current_state: "idle",
    ...overrides,
  };
}

// Intent classification: maps transcript text to department
export function classifyIntent(text: string): DepartmentKey | null {
  if (!text || typeof text !== "string") return null;
  const lower = text.toLowerCase();
  for (const agent of AGENT_DEFINITIONS) {
    if (agent.department === "reception") continue;
    for (const keyword of agent.routingKeywords) {
      if (lower.includes(keyword)) {
        return agent.department;
      }
    }
  }
  return null;
}

// Transcript turn type — Ringg may send structured turns in all_processing_completed
export type TranscriptTurn = {
  speaker: string; // "agent" | "user" | "AGENT" | "USER"
  text: string;
  timestamp?: number;
};

/**
 * Extracts flat text from Ringg's transcript field (string, array of turns, or object).
 * When agentOnly=true, filters to only the agent's lines to avoid false positives
 * from patient's own words during department classification.
 */
export function extractTranscriptText(
  raw: RinggWebhookEvent["transcript"],
  agentOnly = false
): string {
  if (!raw) return "";

  if (Array.isArray(raw)) {
    const turns = raw as TranscriptTurn[];
    const filtered = agentOnly
      ? turns.filter((t) => t.speaker?.toLowerCase() === "agent")
      : turns;
    return filtered.map((t) => t.text ?? "").join(" ");
  }

  if (typeof raw === "string") {
    if (!agentOnly) return raw;
    return raw
      .split("\n")
      .filter((line) => /^(agent|you)\s*:/i.test(line))
      .map((line) => line.replace(/^(agent|you)\s*:\s*/i, ""))
      .join(" ");
  }

  if (typeof raw === "object" && raw !== null) {
    const obj = raw as { text?: string; content?: string };
    return obj.text ?? obj.content ?? "";
  }

  return "";
}

/**
 * Extracts the caller's mobile number from a Ringg webhook payload.
 * Checks multiple field locations since Ringg's field name varies by event type.
 */
export function extractMobileNumber(webhook: RinggWebhookEvent): string | null {
  if (webhook.caller_number) return webhook.caller_number;
  if (webhook.mobile_number) return webhook.mobile_number;
  if (webhook.custom_args_values?.mobile_number) return webhook.custom_args_values.mobile_number;
  if (typeof webhook.metadata?.caller_number === "string") return webhook.metadata.caller_number;
  return null;
}

/**
 * Maps a Ringg agent UUID to our DepartmentKey using env vars.
 * Used to determine which department fired the current webhook.
 */
export function getDepartmentForAgentId(agentId: string | undefined): DepartmentKey {
  if (!agentId) return "reception";
  const envMap: Record<string, DepartmentKey> = {
    [process.env.NEXT_PUBLIC_RECEPTION_AGENT_ID ?? ""]: "reception",
    [process.env.CARDIOLOGY_AGENT_ID ?? ""]:            "cardiology",
    [process.env.NEPHROLOGY_AGENT_ID ?? ""]:            "nephrology",
    [process.env.GP_AGENT_ID ?? ""]:                   "general_physician",
    [process.env.HEPATOLOGY_AGENT_ID ?? ""]:            "hepatology",
    [process.env.FINANCE_AGENT_ID ?? ""]:               "finance",
  };
  return envMap[agentId] ?? "reception";
}

// Get the Ringg agent ID from environment variables for a given department
export function getAgentIdForDepartment(dept: DepartmentKey): string {
  const envMap: Record<DepartmentKey, string> = {
    reception:        process.env.NEXT_PUBLIC_RECEPTION_AGENT_ID ?? "",
    cardiology:       process.env.CARDIOLOGY_AGENT_ID ?? "",
    nephrology:       process.env.NEPHROLOGY_AGENT_ID ?? "",
    general_physician: process.env.GP_AGENT_ID ?? "",
    hepatology:       process.env.HEPATOLOGY_AGENT_ID ?? "",
    finance:          process.env.FINANCE_AGENT_ID ?? "",
  };
  return envMap[dept];
}

// State machine transition
export function transition(
  ctx: SessionContext,
  event: RoutingEvent
): SessionContext {
  const next = { ...ctx };

  switch (event.type) {
    case "CALL_STARTED":
      next.current_state = "reception";
      next.current_department = "reception";
      if (event.patientName) next.patient_name = event.patientName;
      if (event.mobileNumber) next.mobile_number = event.mobileNumber;
      break;

    case "INTENT_DETECTED":
      next.current_state = "routing";
      next.pending_topics = [...ctx.pending_topics, event.intent];
      break;

    case "TRANSFER_INITIATED":
      next.current_state = "routing";
      next.current_department = event.department;
      next.routing_history = [...ctx.routing_history, event.department];
      break;

    case "TRANSFER_COMPLETED":
      next.current_state = "in_department";
      next.current_department = event.department;
      break;

    case "DEPARTMENT_RESOLVED":
      next.current_state = "returning";
      next.resolved_topics = [...ctx.resolved_topics, event.topic];
      next.pending_topics = ctx.pending_topics.filter((t) => t !== event.topic);
      break;

    case "RETURNED_TO_RECEPTION":
      next.current_state = "reception";
      next.current_department = "reception";
      break;

    case "CALL_ENDED":
      next.current_state = "completed";
      break;
  }

  return next;
}

// ── Event types ──────────────────────────────────────────────────────────────

export type RoutingEvent =
  | { type: "CALL_STARTED"; patientName?: string; mobileNumber?: string }
  | { type: "INTENT_DETECTED"; intent: string }
  | { type: "TRANSFER_INITIATED"; department: DepartmentKey }
  | { type: "TRANSFER_COMPLETED"; department: DepartmentKey }
  | { type: "DEPARTMENT_RESOLVED"; topic: string }
  | { type: "RETURNED_TO_RECEPTION" }
  | { type: "CALL_ENDED" };

// ── Webhook event mapping ────────────────────────────────────────────────────

export type RinggWebhookEvent = {
  event?: string;
  event_type?: string;
  call_id: string;
  agent_id?: string;
  session_id?: string;
  caller_number?: string;  // inbound caller's phone — present on call_completed
  mobile_number?: string;  // alternative field name Ringg uses
  transcript?: string | TranscriptTurn[] | { text?: string; content?: string } | unknown;
  custom_args_values?: Record<string, string>;
  metadata?: Record<string, unknown>;
};

export function mapWebhookToRoutingEvent(
  webhook: RinggWebhookEvent
): RoutingEvent | null {
  const eventName = webhook.event ?? webhook.event_type ?? "";
  switch (eventName) {
    case "call_started":
      return {
        type: "CALL_STARTED",
        patientName: webhook.custom_args_values?.patient_name,
        mobileNumber:
          extractMobileNumber(webhook) ??
          webhook.custom_args_values?.mobile_number,
      };
    case "call_ended":
    case "call_completed":
    case "all_processing_completed":
      return { type: "CALL_ENDED" };
    case "transfer_initiated":
      return {
        type: "TRANSFER_INITIATED",
        department: (webhook.metadata?.department as DepartmentKey) ?? "reception",
      };
    case "transfer_completed":
      return {
        type: "TRANSFER_COMPLETED",
        department: (webhook.metadata?.department as DepartmentKey) ?? "reception",
      };
    case "department_resolved":
      return {
        type: "DEPARTMENT_RESOLVED",
        topic: (webhook.metadata?.topic as string) ?? "unknown",
      };
    default: {
      const agentText = extractTranscriptText(webhook.transcript, true);
      if (agentText) {
        const intent = classifyIntent(agentText);
        if (intent) return { type: "INTENT_DETECTED", intent };
      }
      return null;
    }
  }
}
