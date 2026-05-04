// GET/PATCH /api/agents/[id]

import { NextRequest } from "next/server";
import { ringgClient } from "@/lib/ringg/client";
import prisma from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function GET(
  _req: NextRequest,
  { params }: { params: Params }
) {
  const { id } = await params;
  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ agent });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Params }
) {
  const { id } = await params;
  const body: Record<string, unknown> = await req.json();

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) return Response.json({ error: "Not found" }, { status: 404 });

  // Update on Ringg if we have a ringgId and a prompt change
  if (agent.ringgId && body.prompt) {
    await ringgClient.updateAgent(agent.ringgId, {
      introduction_and_objective: String(body.prompt),
    });
  }

  const updated = await prisma.agent.update({
    where: { id },
    data: {
      ...(body.prompt !== undefined && { prompt: String(body.prompt) }),
      ...(body.introMessage !== undefined && { introMessage: String(body.introMessage) }),
      ...(body.status !== undefined && { status: body.status as never }),
      ...(body.voice !== undefined && { voice: String(body.voice) }),
      ...(body.language !== undefined && { language: String(body.language) }),
    },
  });

  return Response.json({ agent: updated });
}
