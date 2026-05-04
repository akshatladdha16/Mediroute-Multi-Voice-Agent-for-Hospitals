// POST /api/handoff
// Manually trigger a department callback (e.g. from the dashboard or tests)

import { NextRequest } from "next/server";
import { ringgClient } from "@/lib/ringg/client";
import { getAgentIdForDepartment } from "@/lib/ringg/handoff";
import prisma from "@/lib/prisma";
import type { DepartmentKey } from "@/lib/ringg/agents";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { session_id, call_id, target_department, mobile_number, patient_name, context } = body as {
    session_id: string;
    call_id: string;
    target_department: DepartmentKey;
    mobile_number: string;
    patient_name?: string;
    context: Record<string, string>;
  };

  const targetAgentId = getAgentIdForDepartment(target_department);
  const fromNumberId  = process.env.RINGG_FROM_NUMBER_ID ?? "";

  if (!targetAgentId) {
    return Response.json(
      { error: `No agent ID configured for ${target_department}` },
      { status: 400 }
    );
  }
  if (!fromNumberId) {
    return Response.json(
      { error: "RINGG_FROM_NUMBER_ID not set in environment" },
      { status: 500 }
    );
  }

  const result = await ringgClient.outboundCall({
    name:           patient_name ?? "Patient",
    mobile_number,
    agent_id:       targetAgentId,
    from_number_id: fromNumberId,
    custom_args_values: {
      ...context,
      session_id,
      target_department,
    },
    parent_call_id: call_id,
  });

  const session = await prisma.session.findUnique({ where: { sessionId: session_id } });
  if (session) {
    await prisma.handoff.create({
      data: {
        sessionId:      session.id,
        fromDepartment: "RECEPTION" as never,
        toDepartment:   target_department.toUpperCase() as never,
      },
    });
  }

  return Response.json({ status: result.status, call_id: result.data?.call_id, targetAgentId });
}
