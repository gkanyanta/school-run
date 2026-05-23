import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schools = await prisma.school.findMany({
    include: {
      _count: { select: { students: true, referrals: true } },
      referrals: { orderBy: { year: "desc" }, take: 3 },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(schools);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const school = await prisma.school.create({ data });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "School", entityId: school.id, details: school.name, userId: session.userId },
  });

  return NextResponse.json(school, { status: 201 });
}
