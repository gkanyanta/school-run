import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "monthly";
  const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());

  if (type === "monthly") {
    const monthlyData = [];
    for (let month = 1; month <= 12; month++) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);

      const [revenue, expenses] = await Promise.all([
        prisma.payment.aggregate({ where: { paidAt: { gte: start, lte: end } }, _sum: { amount: true } }),
        prisma.expense.aggregate({ where: { expenseDate: { gte: start, lte: end } }, _sum: { amount: true } }),
      ]);

      monthlyData.push({
        month,
        revenue: revenue._sum.amount || 0,
        expenses: expenses._sum.amount || 0,
        profit: (revenue._sum.amount || 0) - (expenses._sum.amount || 0),
      });
    }
    return NextResponse.json(monthlyData);
  }

  if (type === "expenses") {
    const categories = ["FUEL", "SALARY", "REPAIRS", "INSURANCE", "AIRTIME", "MARKETING", "OFFICE", "OTHER"];
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59);

    const byCategory = await Promise.all(
      categories.map(async (cat) => {
        const result = await prisma.expense.aggregate({
          where: { category: cat, expenseDate: { gte: start, lte: end } },
          _sum: { amount: true },
        });
        return { category: cat, amount: result._sum.amount || 0 };
      })
    );

    return NextResponse.json(byCategory);
  }

  if (type === "outstanding") {
    const invoices = await prisma.invoice.findMany({
      where: { status: { in: ["PENDING", "OVERDUE"] } },
      include: { customer: { select: { parentName: true, phone: true } }, payments: true },
      orderBy: { dueDate: "asc" },
    });

    return NextResponse.json(invoices);
  }

  return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
}
