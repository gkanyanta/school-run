import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const drivers = await prisma.driver.findMany({
    include: { vehicle: true, routes: true },
    orderBy: { fullName: "asc" },
  });

  return NextResponse.json(drivers);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  if (data.licenseExpiry) data.licenseExpiry = new Date(data.licenseExpiry);

  const driver = await prisma.driver.create({ data });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Driver", entityId: driver.id, details: driver.fullName, userId: session.userId },
  });

  return NextResponse.json(driver, { status: 201 });
}
