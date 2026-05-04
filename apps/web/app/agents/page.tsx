// Agent Management page
export const dynamic = "force-dynamic";

import prisma from "@/lib/prisma";
import { AgentCard } from "@/components/agents/AgentCard";
import { Badge } from "@/components/ui/badge";
import { ProvisionButton } from "@/app/(dashboard)/agents/ProvisionButton";
import { InitiateCallButton } from "@/app/(dashboard)/agents/InitiateCallButton";

async function getAgents() {
  return prisma.agent.findMany({ orderBy: { createdAt: "asc" } });
}

export default async function AgentsPage() {
  const agents = await getAgents();
  const provisioned = agents.filter((a) => a.ringgId).length;

  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Agent Management</h1>
          <p className="text-sm text-gray-500">
            Configure and manage all 6 Ringg AI agents
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={provisioned === 6 ? "success" : "warning"}>
            {provisioned}/6 Provisioned
          </Badge>
          <InitiateCallButton />
          <ProvisionButton />
        </div>
      </div>

      {agents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
          <p className="text-sm font-medium text-gray-600">No agents provisioned yet</p>
          <p className="mt-1 text-xs text-gray-400">
            Click &ldquo;Provision All Agents&rdquo; to create all 6 Ringg AI agents
          </p>
          <ProvisionButton className="mt-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={{
                id: agent.id,
                name: agent.name,
                department: agent.department as string,
                status: agent.status as string,
                ringgId: agent.ringgId,
                introMessage: agent.introMessage,
                kbAttached: agent.kbAttached,
                language: agent.language,
                voice: agent.voice,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
