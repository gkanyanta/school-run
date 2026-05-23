import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const routes = await prisma.route.findMany({
    include: {
      driver: true,
      vehicle: true,
      schools: true,
      _count: { select: { customers: true, pickups: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(routes);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { schoolIds, ...data } = await req.json();

  const route = await prisma.route.create({
    data: {
      ...data,
      schools: schoolIds?.length ? { connect: schoolIds.map((id: string) => ({ id })) } : undefined,
    },
    include: { schools: true, driver: true, vehicle: true },
  });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Route", entityId: route.id, details: route.name, userId: session.userId },
  });

  return NextResponse.json(route, { status: 201 });
}
