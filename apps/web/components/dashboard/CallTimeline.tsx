"use client";

import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import type { LiveSession } from "@/store/dashboard";

const DEPT_COLORS: Record<string, string> = {
  reception: "bg-indigo-500",
  cardiology: "bg-red-500",
  nephrology: "bg-blue-500",
  general_physician: "bg-green-500",
  hepatology: "bg-amber-500",
  finance: "bg-purple-500",
};

const DEPT_LABELS: Record<string, string> = {
  reception: "Reception",
  cardiology: "Cardiology",
  nephrology: "Nephrology",
  general_physician: "Gen. Physician",
  hepatology: "Hepatology",
  finance: "Finance",
};

interface CallTimelineProps {
  sessions: LiveSession[];
}

export function CallTimeline({ sessions }: CallTimelineProps) {
  if (sessions.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-gray-400">
        No active sessions
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
      {sessions.map((session) => (
        <div key={session.sessionId} className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-900">
                {session.patientName ?? "Anonymous"}
              </span>
              <span className="ml-2 text-xs text-gray-400">
                {formatRelativeTime(session.startedAt)}
              </span>
            </div>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white",
                DEPT_COLORS[session.currentDepartment ?? "reception"]
              )}
            >
              {DEPT_LABELS[session.currentDepartment ?? "reception"] ?? "Unknown"}
            </span>
          </div>

          {/* Routing breadcrumb */}
          <div className="flex items-center gap-1 flex-wrap">
            {session.routingHistory.map((dept, i) => (
              <div key={i} className="flex items-center gap-1">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full flex-shrink-0",
                    DEPT_COLORS[dept] ?? "bg-gray-400"
                  )}
                />
                <span className="text-xs text-gray-600">
                  {DEPT_LABELS[dept] ?? dept}
                </span>
                {i < session.routingHistory.length - 1 && (
                  <span className="text-xs text-gray-300 mx-0.5">→</span>
                )}
              </div>
            ))}
          </div>
          <div className="border-b border-gray-100" />
        </div>
      ))}
    </div>
  );
}
