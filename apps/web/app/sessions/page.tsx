// Session History page
export const dynamic = "force-dynamic";

import { Download, Filter } from "lucide-react";
import prisma from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { anonymisePatientName, formatDuration, formatRelativeTime } from "@/lib/utils";

const DEPT_COLORS: Record<string, string> = {
  RECEPTION: "bg-indigo-100 text-indigo-700",
  CARDIOLOGY: "bg-red-100 text-red-700",
  NEPHROLOGY: "bg-blue-100 text-blue-700",
  GENERAL_PHYSICIAN: "bg-green-100 text-green-700",
  HEPATOLOGY: "bg-amber-100 text-amber-700",
  FINANCE: "bg-purple-100 text-purple-700",
};

async function getSessions() {
  return prisma.session.findMany({
    orderBy: { startedAt: "desc" },
    take: 50,
    include: {
      currentAgent: { select: { name: true, department: true } },
      _count: { select: { handoffs: true } },
    },
  });
}

export default async function SessionsPage() {
  const sessions = await getSessions();

  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Session History</h1>
          <p className="text-sm text-gray-500">Complete call routing timeline</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Sessions ({sessions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-sm text-gray-400">
              No sessions recorded yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                    <th className="pb-3 pr-4 font-medium">Patient</th>
                    <th className="pb-3 pr-4 font-medium">Reason</th>
                    <th className="pb-3 pr-4 font-medium">Routing Path</th>
                    <th className="pb-3 pr-4 font-medium">Duration</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 font-medium">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">
                        {anonymisePatientName(s.patientName ?? "")}
                      </td>
                      <td className="py-3 pr-4 max-w-[180px] truncate text-gray-600">
                        {s.visitReason ?? "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {(s.routingHistory as string[]).map((dept, i) => (
                            <span
                              key={i}
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                DEPT_COLORS[dept] ?? "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {dept.replace("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-gray-600">
                        {s.durationSeconds
                          ? formatDuration(s.durationSeconds)
                          : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            s.status === "COMPLETED"
                              ? "success"
                              : s.status === "ACTIVE"
                              ? "warning"
                              : "secondary"
                          }
                        >
                          {s.status as string}
                        </Badge>
                      </td>
                      <td className="py-3 text-gray-500 text-xs">
                        {formatRelativeTime(s.startedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
