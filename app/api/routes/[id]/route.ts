import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { schoolIds, ...data } = await req.json();

  const route = await prisma.route.update({
    where: { id },
    data: {
      ...data,
      schools: schoolIds ? { set: schoolIds.map((sid: string) => ({ id: sid })) } : undefined,
    },
    include: { schools: true, driver: true, vehicle: true },
  });

  return NextResponse.json(route);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.route.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
