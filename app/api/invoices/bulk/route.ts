import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { month, year, dueDate } = await req.json();

  const customers = await prisma.customer.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, monthlyFee: true, parentName: true },
  });

  const invoices = [];
  for (const customer of customers) {
    const existing = await prisma.invoice.findFirst({
      where: { customerId: customer.id, month, year },
    });
    if (!existing) {
      const invoiceNo = `INV-${year}-${month.toString().padStart(2, "0")}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
      const inv = await prisma.invoice.create({
        data: {
          customerId: customer.id,
          invoiceNo,
          amount: customer.monthlyFee,
          dueDate: new Date(dueDate),
          month,
          year,
          status: "PENDING",
        },
      });
      invoices.push(inv);
    }
  }

  await prisma.activityLog.create({
    data: {
      action: "BULK_INVOICE",
      entity: "Invoice",
      details: `Generated ${invoices.length} invoices for ${month}/${year}`,
      userId: session.userId,
    },
  });

  return NextResponse.json({ created: invoices.length });
}
