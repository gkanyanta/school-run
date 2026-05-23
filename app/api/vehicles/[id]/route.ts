import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: { drivers: true, routes: true, fuelLogs: { orderBy: { date: "desc" }, take: 20 }, maintenanceLogs: { orderBy: { date: "desc" }, take: 20 } },
  });

  if (!vehicle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(vehicle);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = await req.json();
  if (data.insuranceExpiry) data.insuranceExpiry = new Date(data.insuranceExpiry);
  if (data.roadTaxExpiry) data.roadTaxExpiry = new Date(data.roadTaxExpiry);
  if (data.lastService) data.lastService = new Date(data.lastService);
  if (data.nextService) data.nextService = new Date(data.nextService);
  const vehicle = await prisma.vehicle.update({ where: { id }, data });
  return NextResponse.json(vehicle);
}
