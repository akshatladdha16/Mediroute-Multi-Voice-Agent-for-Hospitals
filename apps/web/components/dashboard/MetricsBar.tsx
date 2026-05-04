"use client";

import { Phone, Clock, CheckCircle, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatDuration } from "@/lib/utils";

interface MetricsBarProps {
  totalSessions: number;
  activeSessions: number;
  completedSessions: number;
  avgHandleTime: number;
}

export function MetricsBar({
  totalSessions,
  activeSessions,
  completedSessions,
  avgHandleTime,
}: MetricsBarProps) {
  const metrics = [
    {
      label: "Total Calls Today",
      value: totalSessions,
      icon: Phone,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Active Now",
      value: activeSessions,
      icon: Users,
      color: "text-green-600",
      bg: "bg-green-50",
      pulse: activeSessions > 0,
    },
    {
      label: "Completed",
      value: completedSessions,
      icon: CheckCircle,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Avg Handle Time",
      value: formatDuration(avgHandleTime),
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <Card key={m.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`rounded-lg p-2 ${m.bg} flex-shrink-0`}>
                  <Icon className={`h-4 w-4 ${m.color}`} />
                </div>
                <div>
                  <p className={`text-xl font-bold ${m.color}`}>{m.value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
