// Live Call Monitor — dashboard home page
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { LiveDashboard } from "./LiveDashboard";

async function getDashboardData() {
  const [agents, todayStats] = await Promise.all([
    prisma.agent.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.session.aggregate({
      where: {
        startedAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
      _count: { id: true },
      _avg: { durationSeconds: true },
    }),
  ]);

  const activeSessions = await prisma.session.count({
    where: { status: "ACTIVE" },
  });

  const completedToday = await prisma.session.count({
    where: {
      status: "COMPLETED",
      startedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    },
  });

  return {
    agents,
    totalCallsToday: todayStats._count.id,
    activeSessions,
    completedToday,
    avgHandleTime: Math.round(todayStats._avg.durationSeconds ?? 0),
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <Suspense>
      <LiveDashboard initialData={data} />
    </Suspense>
  );
}
