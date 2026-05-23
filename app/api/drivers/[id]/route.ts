import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const driver = await prisma.driver.findUnique({
    where: { id },
    include: { vehicle: true, routes: true, salaries: { orderBy: { year: "desc" }, take: 12 }, attendance: { orderBy: { date: "desc" }, take: 30 } },
  });

  if (!driver) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(driver);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = await req.json();
  if (data.licenseExpiry) data.licenseExpiry = new Date(data.licenseExpiry);
  const driver = await prisma.driver.update({ where: { id }, data });
  return NextResponse.json(driver);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.driver.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
