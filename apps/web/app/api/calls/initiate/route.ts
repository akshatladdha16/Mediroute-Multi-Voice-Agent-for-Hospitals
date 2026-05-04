// POST /api/calls/initiate
// Initiates an outbound call to a patient via the Reception agent.
// Reception handles all routing — departments are never the first point of contact.

import { NextRequest } from "next/server";
import { ringgClient } from "@/lib/ringg/client";
import { getAgentIdForDepartment } from "@/lib/ringg/handoff";

export async function POST(req: NextRequest) {
  const { mobile_number, patient_name } = await req.json() as {
    mobile_number: string;
    patient_name: string;
  };

  if (!mobile_number || !patient_name) {
    return Response.json({ error: "mobile_number and patient_name are required" }, { status: 400 });
  }

  const receptionId  = getAgentIdForDepartment("reception");
  const fromNumberId = process.env.RINGG_FROM_NUMBER_ID ?? "";

  if (!receptionId) {
    return Response.json({ error: "Reception agent not provisioned — set NEXT_PUBLIC_RECEPTION_AGENT_ID" }, { status: 500 });
  }
  if (!fromNumberId) {
    return Response.json({ error: "RINGG_FROM_NUMBER_ID not set" }, { status: 500 });
  }

  const sessionId = `outbound_${Date.now()}`;

  const result = await ringgClient.outboundCall({
    name:           patient_name,
    mobile_number,
    agent_id:       receptionId,
    from_number_id: fromNumberId,
    custom_args_values: {
      session_id:   sessionId,
      patient_name,
      mobile_number,
    },
  });

  if (result.status !== "success") {
    return Response.json({ error: result.message ?? "Call failed" }, { status: 502 });
  }

  return Response.json({ call_id: result.data?.call_id, session_id: sessionId });
}
