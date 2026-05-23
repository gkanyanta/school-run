import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "";
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  let dateFilter = {};
  if (month && year) {
    const start = new Date(parseInt(year), parseInt(month) - 1, 1);
    const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
    dateFilter = { expenseDate: { gte: start, lte: end } };
  }

  const expenses = await prisma.expense.findMany({
    where: { AND: [category ? { category } : {}, dateFilter] },
    orderBy: { expenseDate: "desc" },
  });

  return NextResponse.json(expenses);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const expense = await prisma.expense.create({ data });

  await prisma.activityLog.create({
    data: { action: "CREATE", entity: "Expense", entityId: expense.id, details: expense.description, userId: session.userId },
  });

  return NextResponse.json(expense, { status: 201 });
}
