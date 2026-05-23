import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";

  const customers = await prisma.customer.findMany({
    where: {
      AND: [
        search ? {
          OR: [
            { parentName: { contains: search } },
            { phone: { contains: search } },
            { students: { some: { name: { contains: search } } } },
          ],
        } : {},
        status ? { status } : {},
      ],
    },
    include: {
      students: { include: { school: true } },
      route: true,
      _count: { select: { invoices: true, payments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const { students, ...customerData } = data;

  const customer = await prisma.customer.create({
    data: {
      ...customerData,
      students: students?.length
        ? {
            create: students.map((s: { name: string; grade?: string; schoolId?: string }) => ({
              name: s.name,
              grade: s.grade,
              schoolId: s.schoolId || null,
            })),
          }
        : undefined,
    },
    include: { students: true },
  });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Customer", entityId: customer.id, details: customer.parentName, userId: session.userId },
  });

  return NextResponse.json(customer, { status: 201 });
}
