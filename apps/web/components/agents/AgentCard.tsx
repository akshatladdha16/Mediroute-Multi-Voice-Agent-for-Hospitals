"use client";

import { useState } from "react";
import {
  Heart, Droplets, Stethoscope, Activity, CreditCard, Phone,
  Edit2, RefreshCw, CheckCircle, Info, type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AGENT_DEFINITIONS } from "@/lib/ringg/agents";

const DEPT_ICONS: Record<string, LucideIcon> = {
  RECEPTION: Phone,
  CARDIOLOGY: Heart,
  NEPHROLOGY: Droplets,
  GENERAL_PHYSICIAN: Stethoscope,
  HEPATOLOGY: Activity,
  FINANCE: CreditCard,
};

const DEPT_COLORS: Record<string, string> = {
  RECEPTION: "border-l-indigo-500",
  CARDIOLOGY: "border-l-red-500",
  NEPHROLOGY: "border-l-blue-500",
  GENERAL_PHYSICIAN: "border-l-green-500",
  HEPATOLOGY: "border-l-amber-500",
  FINANCE: "border-l-purple-500",
};

interface AgentCardProps {
  agent: {
    id: string;
    name: string;
    department: string;
    status: string;
    ringgId: string | null;
    introMessage: string | null;
    kbAttached: boolean;
    language: string;
    voice: string;
  };
  onReprovision?: (id: string) => void;
}

export function AgentCard({ agent, onReprovision }: AgentCardProps) {
  const [reprovisioning, setReprovisioning] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const Icon = DEPT_ICONS[agent.department] ?? Phone;
  const borderColor = DEPT_COLORS[agent.department] ?? "border-l-gray-400";
  const def = AGENT_DEFINITIONS.find(
    (d) => d.department === agent.department.toLowerCase()
  );

  const handleReprovision = async () => {
    setReprovisioning(true);
    try {
      await fetch("/api/agents/provision", { method: "POST" });
      onReprovision?.(agent.id);
    } finally {
      setReprovisioning(false);
    }
  };

  return (
    <Card className={cn("border-l-4", borderColor)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-gray-600" />
            <CardTitle className="text-sm">{agent.name}</CardTitle>
          </div>
          <Badge
            variant={
              agent.status === "ONLINE"
                ? "success"
                : agent.status === "BUSY"
                ? "warning"
                : "secondary"
            }
          >
            {agent.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Call Purpose */}
        {def && (
          <div className="rounded-md bg-gray-50 px-3 py-2">
            <p className="text-xs font-medium text-gray-500 mb-0.5">Call Purpose</p>
            <p className="text-xs text-gray-700 leading-relaxed">{def.callPurpose}</p>
          </div>
        )}

        {/* Intro message */}
        {agent.introMessage && (
          <p className="text-xs text-gray-400 line-clamp-2 italic">
            &ldquo;{agent.introMessage}&rdquo;
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-gray-400">Language</span>
            <p className="font-medium text-gray-700">{agent.language}</p>
          </div>
          <div>
            <span className="text-gray-400">Ringg ID</span>
            <p className="font-medium text-gray-700 truncate">
              {agent.ringgId ? agent.ringgId.slice(0, 12) + "..." : "Not provisioned"}
            </p>
          </div>
        </div>

        {/* Additional Info (expandable) */}
        {def && (
          <div>
            <button
              onClick={() => setShowInfo((v) => !v)}
              className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
            >
              <Info className="h-3 w-3" />
              {showInfo ? "Hide details" : "Additional info"}
            </button>
            {showInfo && (
              <p className="mt-1.5 text-xs text-gray-500 leading-relaxed border-l-2 border-indigo-100 pl-2">
                {def.additionalInfo}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          {agent.kbAttached ? (
            <Badge variant="success" className="text-xs gap-1">
              <CheckCircle className="h-3 w-3" />
              KB Attached
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs">No KB</Badge>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="outline" size="sm" className="flex-1 text-xs gap-1">
            <Edit2 className="h-3 w-3" />
            Edit Prompt
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 text-xs gap-1"
            onClick={handleReprovision}
            disabled={reprovisioning}
          >
            <RefreshCw className={cn("h-3 w-3", reprovisioning && "animate-spin")} />
            Re-provision
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
