import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const customerId = searchParams.get("customerId") || "";

  const invoices = await prisma.invoice.findMany({
    where: {
      AND: [
        status ? { status } : {},
        customerId ? { customerId } : {},
      ],
    },
    include: {
      customer: { select: { parentName: true, phone: true }, include: { students: { select: { name: true, school: { select: { name: true } } } } } },
      payments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(invoices);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const invoiceNo = `INV-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

  const invoice = await prisma.invoice.create({
    data: { ...data, invoiceNo },
    include: { customer: { select: { parentName: true } } },
  });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Invoice", entityId: invoice.id, details: invoice.invoiceNo, userId: session.userId },
  });

  return NextResponse.json(invoice, { status: 201 });
}
