import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId") || "";

  const payments = await prisma.payment.findMany({
    where: customerId ? { customerId } : {},
    include: {
      customer: { select: { parentName: true, phone: true } },
      invoice: { select: { invoiceNo: true } },
    },
    orderBy: { paidAt: "desc" },
  });

  return NextResponse.json(payments);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const payment = await prisma.payment.create({
    data,
    include: { customer: { select: { parentName: true } }, invoice: true },
  });

  if (data.invoiceId) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: data.invoiceId },
      include: { payments: true },
    });
    if (invoice) {
      const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
      if (totalPaid >= invoice.amount) {
        await prisma.invoice.update({
          where: { id: data.invoiceId },
          data: { status: "PAID", paidDate: new Date() },
        });
      }
    }
  }

  await prisma.activityLog.create({
    data: { action: "PAYMENT", entity: "Payment", entityId: payment.id, details: `ZMW ${data.amount}`, userId: session.userId },
  });

  return NextResponse.json(payment, { status: 201 });
}
