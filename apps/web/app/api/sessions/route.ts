// GET /api/sessions  — paginated session list
// POST /api/sessions — create or upsert a session

import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const status = searchParams.get("status") ?? undefined;
  const department = searchParams.get("department") ?? undefined;

  const where = {
    ...(status && { status: status as never }),
    ...(department && {
      routingHistory: { has: department },
    }),
  };

  const [sessions, total] = await Promise.all([
    prisma.session.findMany({
      where,
      orderBy: { startedAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: {
        currentAgent: { select: { name: true, department: true } },
        _count: { select: { handoffs: true } },
      },
    }),
    prisma.session.count({ where }),
  ]);

  return Response.json({ sessions, total, page, limit });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const session = await prisma.session.upsert({
    where: { sessionId: body.session_id },
    create: {
      sessionId: body.session_id,
      patientName: body.patient_name,
      mobileNumber: body.mobile_number,
      visitReason: body.visit_reason,
      language: body.language ?? "en-IN",
    },
    update: {
      patientName: body.patient_name,
      visitReason: body.visit_reason,
    },
  });

  return Response.json({ session }, { status: 201 });
}
