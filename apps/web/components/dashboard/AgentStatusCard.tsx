"use client";

import {
  Heart,
  Droplets,
  Stethoscope,
  Activity,
  CreditCard,
  Phone,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentState } from "@/store/dashboard";

const DEPT_ICONS: Record<string, LucideIcon> = {
  RECEPTION: Phone,
  CARDIOLOGY: Heart,
  NEPHROLOGY: Droplets,
  GENERAL_PHYSICIAN: Stethoscope,
  HEPATOLOGY: Activity,
  FINANCE: CreditCard,
};

const DEPT_COLORS: Record<string, string> = {
  RECEPTION: "bg-indigo-500",
  CARDIOLOGY: "bg-red-500",
  NEPHROLOGY: "bg-blue-500",
  GENERAL_PHYSICIAN: "bg-green-500",
  HEPATOLOGY: "bg-amber-500",
  FINANCE: "bg-purple-500",
};

const STATUS_CONFIG = {
  ONLINE: { label: "Online", variant: "success" as const, dot: "bg-green-400" },
  BUSY: { label: "On Call", variant: "warning" as const, dot: "bg-amber-400 animate-pulse" },
  IDLE: { label: "Idle", variant: "secondary" as const, dot: "bg-gray-300" },
  OFFLINE: { label: "Offline", variant: "destructive" as const, dot: "bg-red-400" },
};

export function AgentStatusCard({ agent }: { agent: AgentState }) {
  const Icon = DEPT_ICONS[agent.department] ?? Phone;
  const colorClass = DEPT_COLORS[agent.department] ?? "bg-gray-500";
  const statusCfg = STATUS_CONFIG[agent.status] ?? STATUS_CONFIG.IDLE;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={cn("rounded-lg p-2.5 text-white flex-shrink-0", colorClass)}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">{agent.name}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {agent.department.replace("_", " ")}
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={cn("h-2 w-2 rounded-full", statusCfg.dot)} />
            <Badge variant={statusCfg.variant} className="text-xs">
              {statusCfg.label}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
