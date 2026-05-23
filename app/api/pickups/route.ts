import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const routeId = searchParams.get("routeId");

  let dateFilter = {};
  if (date) {
    const d = new Date(date);
    const start = new Date(d.setHours(0, 0, 0, 0));
    const end = new Date(d.setHours(23, 59, 59, 999));
    dateFilter = { date: { gte: start, lte: end } };
  }

  const pickups = await prisma.pickup.findMany({
    where: { ...dateFilter, ...(routeId ? { routeId } : {}) },
    include: {
      student: { include: { customer: { select: { parentName: true } }, school: true } },
      route: { include: { driver: true } },
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(pickups);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  data.date = new Date(data.date);

  const pickup = await prisma.pickup.create({
    data,
    include: { student: true, route: true },
  });

  return NextResponse.json(pickup, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, status, notes } = await req.json();
  const pickup = await prisma.pickup.update({ where: { id }, data: { status, notes } });
  return NextResponse.json(pickup);
}
