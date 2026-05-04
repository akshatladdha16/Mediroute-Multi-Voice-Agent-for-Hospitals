// POST /api/webhooks/ringg
// Receives Ringg AI call events and drives the routing state machine

import { NextRequest } from "next/server";
import { createHmac } from "crypto";
import prisma from "@/lib/prisma";
import {
  mapWebhookToRoutingEvent,
  transition,
  createSessionContext,
  classifyIntent,
  extractTranscriptText,
  extractMobileNumber,
  getDepartmentForAgentId,
  getAgentIdForDepartment,
  type RinggWebhookEvent,
  type SessionContext,
} from "@/lib/ringg/handoff";
import { ringgClient } from "@/lib/ringg/client";
import { sseEmitter } from "@/lib/sse-emitter";

function verifySignature(body: string, signature: string): boolean {
  if (!process.env.WEBHOOK_SECRET) return true; // skip verification in dev
  const expected = createHmac("sha256", process.env.WEBHOOK_SECRET)
    .update(body)
    .digest("hex");
  return `sha256=${expected}` === signature;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("x-ringg-signature") ?? "";

  if (!verifySignature(rawBody, sig)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let webhook: RinggWebhookEvent;
  try {
    webhook = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const sessionId =
    webhook.session_id ?? webhook.custom_args_values?.session_id ?? webhook.call_id;

  const eventName = webhook.event ?? webhook.event_type ?? "";
  const isCallCompletion =
    eventName === "call_completed" || eventName === "all_processing_completed";

  // Load or create session context from DB
  const session = await prisma.session.findUnique({
    where: { sessionId },
    include: { currentAgent: true },
  });

  // Determine which department is currently active based on the firing agent
  const currentDept = getDepartmentForAgentId(webhook.agent_id);

  let ctx: SessionContext = session
    ? {
        session_id: session.sessionId,
        patient_name: session.patientName ?? undefined,
        mobile_number: session.mobileNumber ?? undefined,
        visit_reason: session.visitReason ?? undefined,
        routing_history: session.routingHistory as never[],
        resolved_topics: session.resolvedTopics,
        pending_topics: session.pendingTopics,
        call_started_at: session.startedAt.toISOString(),
        language: session.language,
        current_state: session.status === "COMPLETED" ? "completed" : "reception",
        current_department: currentDept,
      }
    : createSessionContext({ session_id: sessionId });

  // Capture mobile number from webhook if not yet in session
  const incomingMobile = extractMobileNumber(webhook);
  if (incomingMobile && !ctx.mobile_number) {
    ctx = { ...ctx, mobile_number: incomingMobile };
  }

  // Run state machine transition
  const event = mapWebhookToRoutingEvent(webhook);
  if (event) {
    ctx = transition(ctx, event);
  }

  // ── Routing decision on call completion ──────────────────────────────────
  let outboundTriggered = session?.outboundTriggered ?? false;

  if (isCallCompletion && !outboundTriggered) {
    const transcript = webhook.transcript;
    const hasTranscript = !!extractTranscriptText(transcript);

    // Trigger on all_processing_completed (always has full transcript),
    // or immediately on call_completed if transcript is already present.
    const shouldTriggerNow =
      eventName === "all_processing_completed" ||
      (eventName === "call_completed" && hasTranscript);

    if (shouldTriggerNow) {
      const agentText = extractTranscriptText(transcript, true);
      const fullText  = extractTranscriptText(transcript, false);
      const detectedDept = classifyIntent(agentText) ?? classifyIntent(fullText);

      const mobile       = ctx.mobile_number ?? incomingMobile ?? "";
      const fromNumberId = process.env.RINGG_FROM_NUMBER_ID ?? "";
      const patientName  = ctx.patient_name ?? "Patient";

      console.log("[MediRoute] routing decision: " + JSON.stringify({
        eventName,
        currentDept,
        agentText: agentText.slice(0, 300),
        detectedDept,
        mobile: mobile || "MISSING",
        fromNumberId: fromNumberId ? "set" : "MISSING",
        outboundTriggered,
      }));

      if (detectedDept && mobile && fromNumberId) {
        const isReceptionCall = currentDept === "reception";

        if (isReceptionCall) {
          // Reception just ended → call patient with the target department agent
          const targetAgentId = getAgentIdForDepartment(detectedDept);
          if (targetAgentId) {
            try {
              const result = await ringgClient.outboundCall({
                name: patientName,
                mobile_number: mobile,
                agent_id: targetAgentId,
                from_number_id: fromNumberId,
                custom_args_values: {
                  session_id:      ctx.session_id,
                  patient_name:    patientName,
                  visit_reason:    detectedDept,
                  routing_history: ctx.routing_history.join(","),
                  pending_topics:  ctx.pending_topics.join(","),
                },
                parent_call_id: webhook.call_id,
              });

              outboundTriggered = true;
              ctx = transition(ctx, { type: "TRANSFER_INITIATED", department: detectedDept });

              // Log outbound call event
              const dbSess = await prisma.session.findUnique({ where: { sessionId }, select: { id: true } });
              if (dbSess) {
                await prisma.callEvent.create({
                  data: {
                    sessionId:  dbSess.id,
                    eventType:  "OUTBOUND_CALL_INITIATED" as never,
                    agentId:    targetAgentId,
                    department: detectedDept.toUpperCase() as never,
                    payload:    { target_department: detectedDept, outbound_call_id: result.data?.call_id } as never,
                  },
                });
              }
            } catch (err) {
              console.error("[MediRoute] outboundCall to dept failed:", err);
            }
          }
        } else {
          // Department call just ended → mark resolved, decide next step
          ctx = transition(ctx, { type: "DEPARTMENT_RESOLVED", topic: currentDept });

          if (ctx.pending_topics.length > 0) {
            // More topics remain → call Reception back
            const receptionId = getAgentIdForDepartment("reception");
            if (receptionId && mobile && fromNumberId) {
              try {
                await ringgClient.outboundCall({
                  name: patientName,
                  mobile_number: mobile,
                  agent_id: receptionId,
                  from_number_id: fromNumberId,
                  custom_args_values: {
                    session_id:      ctx.session_id,
                    patient_name:    patientName,
                    routing_history: ctx.routing_history.join(","),
                    pending_topics:  ctx.pending_topics.join(","),
                  },
                  parent_call_id: webhook.call_id,
                });
                outboundTriggered = true;
                ctx = transition(ctx, { type: "RETURNED_TO_RECEPTION" });
              } catch (err) {
                console.error("[MediRoute] return-to-reception outboundCall failed:", err);
              }
            }
          } else {
            // All topics resolved → close session
            ctx = transition(ctx, { type: "CALL_ENDED" });
            outboundTriggered = true;
          }
        }
      }
    }
  }
  // ── End routing decision ─────────────────────────────────────────────────

  // Persist the updated context
  const sessionData = {
    patientName:      ctx.patient_name,
    mobileNumber:     ctx.mobile_number,
    visitReason:      ctx.visit_reason,
    language:         ctx.language,
    routingHistory:   ctx.routing_history,
    resolvedTopics:   ctx.resolved_topics,
    pendingTopics:    ctx.pending_topics,
    outboundTriggered,
    status:
      ctx.current_state === "completed"
        ? ("COMPLETED" as const)
        : ("ACTIVE" as const),
    endedAt:
      ctx.current_state === "completed" ? new Date() : undefined,
  };

  await prisma.session.upsert({
    where:  { sessionId },
    create: { sessionId, ...sessionData, outboundTriggered: false },
    update: sessionData,
  });

  // Log the routing event
  if (event) {
    const dbSess = await prisma.session.findUnique({ where: { sessionId }, select: { id: true } });
    if (dbSess) {
      await prisma.callEvent.create({
        data: {
          sessionId: dbSess.id,
          eventType: mapEventTypeToEnum(event.type),
          payload:   webhook as object as never,
        },
      });
    }
  }

  // Push real-time update to SSE clients
  sseEmitter.emit("update", {
    type:        "session_update",
    sessionId,
    state:       ctx.current_state,
    department:  ctx.current_department,
    patientName: ctx.patient_name,
    timestamp:   new Date().toISOString(),
  });

  return Response.json({ ok: true });
}

function mapEventTypeToEnum(type: string): never {
  const map: Record<string, string> = {
    CALL_STARTED:        "CALL_STARTED",
    CALL_ENDED:          "CALL_ENDED",
    INTENT_DETECTED:     "INTENT_DETECTED",
    TRANSFER_INITIATED:  "TRANSFER_INITIATED",
    TRANSFER_COMPLETED:  "TRANSFER_COMPLETED",
    DEPARTMENT_RESOLVED: "DEPARTMENT_RESOLVED",
    RETURNED_TO_RECEPTION: "TRANSFER_INITIATED",
  };
  return (map[type] ?? "CALL_STARTED") as never;
}
