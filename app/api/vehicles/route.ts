import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const vehicles = await prisma.vehicle.findMany({
    include: { drivers: true, routes: true, _count: { select: { fuelLogs: true, maintenanceLogs: true } } },
    orderBy: { plateNumber: "asc" },
  });

  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  if (data.insuranceExpiry) data.insuranceExpiry = new Date(data.insuranceExpiry);
  if (data.roadTaxExpiry) data.roadTaxExpiry = new Date(data.roadTaxExpiry);
  if (data.lastService) data.lastService = new Date(data.lastService);
  if (data.nextService) data.nextService = new Date(data.nextService);

  const vehicle = await prisma.vehicle.create({ data });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Vehicle", entityId: vehicle.id, details: vehicle.plateNumber, userId: session.userId },
  });

  return NextResponse.json(vehicle, { status: 201 });
}
