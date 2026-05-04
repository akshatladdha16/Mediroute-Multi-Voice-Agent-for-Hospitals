// POST /api/agents/provision
// Creates all 6 Ringg agents idempotently and stores them in the database

import { NextRequest } from "next/server";
import { ringgClient } from "@/lib/ringg/client";
import { AGENT_DEFINITIONS } from "@/lib/ringg/agents";
import prisma from "@/lib/prisma";

export async function POST(_req: NextRequest) {
  const results: { department: string; envKey: string; agentId: string; status: string }[] = [];

  for (const def of AGENT_DEFINITIONS) {
    try {
      // 1. Check env var — if the operator already set it, skip Ringg API entirely
      const envAgentId = process.env[def.envKey] ?? "";

      // 2. Check if agent already exists in DB
      const existing = await prisma.agent.findFirst({
        where: { department: def.department.toUpperCase() as never },
      });

      let ringgId = envAgentId || existing?.ringgId || null;

      // 3. Provision on Ringg only if we don't have an ID yet
      if (!ringgId) {
        const voiceId = process.env.RINGG_VOICE_ID;
        if (!voiceId) {
          results.push({
            department: def.department,
            envKey: def.envKey,
            agentId: "",
            status: `no agent ID — add ${def.envKey}=<agent-id> to .env then re-provision`,
          });
          continue;
        }
        const created = await ringgClient.createAgent({
          agent_name: def.agent_name,
          agent_type: def.agent_type,
          intro_message: def.intro_message,
          introduction_and_objective: def.introduction_and_objective,
          task: def.task,
          response_guidelines: def.response_guidelines,
          primary_language: def.primary_language,
          secondary_language: def.secondary_language,
          custom_variables: def.custom_variables,
          voice_id: voiceId,
        });
        ringgId = created.data.id;
      }

      // Upsert in our database
      const dept = def.department.toUpperCase() as never;
      const agentType =
        def.agent_type === "inbound" ? "INBOUND" : "OUTBOUND_INBOUND";

      await prisma.agent.upsert({
        where: { ringgId: ringgId! },
        create: {
          ringgId: ringgId!,
          name: def.agent_name,
          type: agentType as never,
          department: dept,
          status: "ONLINE" as never,
          prompt: `${def.introduction_and_objective}\n\n${def.task}`,
          introMessage: def.intro_message,
        },
        update: {
          name: def.agent_name,
          status: "ONLINE" as never,
        },
      });

      results.push({ department: def.department, envKey: def.envKey, agentId: ringgId!, status: "ok" });
    } catch (err) {
      results.push({
        department: def.department,
        envKey: def.envKey,
        agentId: "",
        status: `error: ${(err as Error).message}`,
      });
    }
  }

  return Response.json({ results });
}

export async function GET() {
  const agents = await prisma.agent.findMany({ orderBy: { createdAt: "asc" } });
  return Response.json({ agents });
}
