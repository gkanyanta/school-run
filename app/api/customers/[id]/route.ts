import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      students: { include: { school: true } },
      route: { include: { driver: true } },
      invoices: { orderBy: { createdAt: "desc" }, take: 10 },
      payments: { orderBy: { paidAt: "desc" }, take: 10 },
      subscriptions: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(customer);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const data = await req.json();
  const { students, ...customerData } = data;

  const customer = await prisma.customer.update({
    where: { id },
    data: customerData,
    include: { students: true },
  });

  await prisma.activityLog.create({
    data: { action: "UPDATE", entity: "Customer", entityId: id, details: customer.parentName, userId: session.userId },
  });

  return NextResponse.json(customer);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  await prisma.customer.delete({ where: { id } });

  await prisma.activityLog.create({
    data: { action: "DELETE", entity: "Customer", entityId: id, userId: session.userId },
  });

  return NextResponse.json({ ok: true });
}
