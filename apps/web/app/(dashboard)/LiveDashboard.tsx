"use client";

import { useEffect } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { useSSE } from "@/lib/hooks/useSSE";
import { MetricsBar } from "@/components/dashboard/MetricsBar";
import { AgentStatusCard } from "@/components/dashboard/AgentStatusCard";
import { LiveCallMap } from "@/components/dashboard/LiveCallMap";
import { CallTimeline } from "@/components/dashboard/CallTimeline";
import { RinggWebWidget } from "@/components/widget/RinggWebWidget";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface InitialData {
  agents: Array<{
    id: string;
    ringgId: string | null;
    name: string;
    department: string;
    status: string;
  }>;
  totalCallsToday: number;
  activeSessions: number;
  completedToday: number;
  avgHandleTime: number;
}

export function LiveDashboard({ initialData }: { initialData: InitialData }) {
  const { agents, liveSessions, sseConnected, setAgents, setMetrics } =
    useDashboardStore();

  // Bootstrap store with server-fetched data
  useEffect(() => {
    setAgents(
      initialData.agents.map((a) => ({
        id: a.id,
        ringgId: a.ringgId,
        name: a.name,
        department: a.department,
        status: a.status as never,
      }))
    );
    setMetrics({
      totalCallsToday: initialData.totalCallsToday,
      avgHandleTime: initialData.avgHandleTime,
    });
  }, [initialData, setAgents, setMetrics]);

  // Connect SSE
  useSSE();

  const displayAgents = agents.length > 0 ? agents : initialData.agents.map((a) => ({
    id: a.id,
    ringgId: a.ringgId,
    name: a.name,
    department: a.department,
    status: a.status as never,
  }));

  return (
    <div className="flex flex-col gap-5 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Live Call Monitor</h1>
          <p className="text-sm text-gray-500">Real-time voice agent routing dashboard</p>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium",
            sseConnected
              ? "bg-green-50 text-green-700"
              : "bg-gray-100 text-gray-500"
          )}
        >
          {sseConnected ? (
            <Wifi className="h-3 w-3" />
          ) : (
            <WifiOff className="h-3 w-3" />
          )}
          {sseConnected ? "Live" : "Connecting..."}
        </div>
      </div>

      {/* KPI Metrics */}
      <MetricsBar
        totalSessions={initialData.totalCallsToday}
        activeSessions={initialData.activeSessions}
        completedSessions={initialData.completedToday}
        avgHandleTime={initialData.avgHandleTime}
      />

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Agent routing diagram */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Agent Routing Map</CardTitle>
            </CardHeader>
            <CardContent>
              <LiveCallMap sessions={liveSessions} />
            </CardContent>
          </Card>
        </div>

        {/* Active call timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Active Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <CallTimeline sessions={liveSessions} />
          </CardContent>
        </Card>
      </div>

      {/* Agent status grid */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Agent Status</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {displayAgents.map((agent) => (
            <AgentStatusCard key={agent.id} agent={agent} />
          ))}
        </div>
      </div>

      {/* Ringg voice widget */}
      <RinggWebWidget />
    </div>
  );
}
