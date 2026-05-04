// GET /api/analytics — aggregated call analytics

import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const days = parseInt(searchParams.get("days") ?? "30");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  // Calls per department
  const callsPerDept = await prisma.session.groupBy({
    by: ["routingHistory"],
    where: { startedAt: { gte: since } },
    _count: { id: true },
  });

  // Department breakdown from routing history
  const deptCounts: Record<string, number> = {};
  for (const row of callsPerDept) {
    for (const dept of row.routingHistory) {
      deptCounts[dept] = (deptCounts[dept] ?? 0) + row._count.id;
    }
  }

  // Average handle time
  const completedSessions = await prisma.session.findMany({
    where: {
      status: "COMPLETED",
      startedAt: { gte: since },
      durationSeconds: { not: null },
    },
    select: { durationSeconds: true, routingHistory: true },
  });

  const avgHandleTime =
    completedSessions.length > 0
      ? completedSessions.reduce((a, s) => a + (s.durationSeconds ?? 0), 0) /
        completedSessions.length
      : 0;

  // Total sessions stats
  const [totalSessions, activeSessions, completedCount] = await Promise.all([
    prisma.session.count({ where: { startedAt: { gte: since } } }),
    prisma.session.count({ where: { status: "ACTIVE" } }),
    prisma.session.count({
      where: { status: "COMPLETED", startedAt: { gte: since } },
    }),
  ]);

  // Calls by hour (for heatmap)
  const recentSessions = await prisma.session.findMany({
    where: { startedAt: { gte: since } },
    select: { startedAt: true },
  });

  const hourlyDistribution = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: recentSessions.filter(
      (s) => new Date(s.startedAt).getHours() === h
    ).length,
  }));

  // Agent status summary
  const agentStatuses = await prisma.agent.findMany({
    select: { name: true, department: true, status: true },
  });

  return Response.json({
    summary: {
      totalSessions,
      activeSessions,
      completedSessions: completedCount,
      avgHandleTime: Math.round(avgHandleTime),
    },
    callsPerDepartment: Object.entries(deptCounts).map(([dept, count]) => ({
      department: dept,
      count,
    })),
    hourlyDistribution,
    agentStatuses,
    period: { days, since: since.toISOString() },
  });
}
