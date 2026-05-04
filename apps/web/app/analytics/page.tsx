// Analytics page — call metrics and visualizations
export const dynamic = "force-dynamic";

import { BarChart3, TrendingUp, Clock, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { AnalyticsCharts } from "@/app/(dashboard)/analytics/AnalyticsCharts";
import prisma from "@/lib/prisma";
import { formatDuration } from "@/lib/utils";

async function getAnalytics() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [totalSessions, activeSessions, completedSessions, sessions] = await Promise.all([
    prisma.session.count({ where: { startedAt: { gte: since } } }),
    prisma.session.count({ where: { status: "ACTIVE" } }),
    prisma.session.findMany({
      where: { status: "COMPLETED", startedAt: { gte: since }, durationSeconds: { not: null } },
      select: { durationSeconds: true, routingHistory: true, startedAt: true },
    }),
    prisma.session.findMany({
      where: { startedAt: { gte: since } },
      select: { routingHistory: true, startedAt: true },
    }),
  ]);

  const avgHandleTime =
    completedSessions.length > 0
      ? Math.round(
          completedSessions.reduce((a: number, s) => a + (s.durationSeconds ?? 0), 0) /
            completedSessions.length
        )
      : 0;

  const deptCounts: Record<string, number> = {};
  for (const s of sessions) {
    for (const dept of s.routingHistory as string[]) {
      deptCounts[dept] = (deptCounts[dept] ?? 0) + 1;
    }
  }
  const callsPerDept = Object.entries(deptCounts).map(([dept, count]) => ({
    department: dept.replace("_", " "),
    count,
  }));

  const hourlyDistribution = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h}:00`,
    calls: sessions.filter(
      (s) => new Date(s.startedAt).getHours() === h
    ).length,
  }));

  const weeklyTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000);
    return {
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      calls: sessions.filter(
        (s) => new Date(s.startedAt).toDateString() === d.toDateString()
      ).length,
    };
  });

  return {
    summary: { totalSessions, activeSessions, completedCount: completedSessions.length, avgHandleTime },
    callsPerDept,
    hourlyDistribution,
    weeklyTrend,
  };
}

export default async function AnalyticsPage() {
  const data = await getAnalytics();

  const kpis = [
    { label: "Total Calls (30d)", value: data.summary.totalSessions, icon: BarChart3, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Avg Handle Time", value: formatDuration(data.summary.avgHandleTime), icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Completion Rate", value: data.summary.totalSessions > 0 ? `${Math.round((data.summary.completedCount / data.summary.totalSessions) * 100)}%` : "—", icon: Target, color: "text-green-600", bg: "bg-green-50" },
    { label: "Currently Active", value: data.summary.activeSessions, icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
  ];

  return (
    <div className="flex flex-col gap-5 p-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500">Call performance metrics — last 30 days</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 ${kpi.bg}`}>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <div>
                    <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                    <p className="text-xs text-gray-500">{kpi.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AnalyticsCharts
        callsPerDept={data.callsPerDept}
        hourlyDistribution={data.hourlyDistribution}
        weeklyTrend={data.weeklyTrend}
      />
    </div>
  );
}
