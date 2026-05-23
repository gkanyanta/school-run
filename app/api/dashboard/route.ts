import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);

  const [
    totalCustomers,
    activeCustomers,
    monthlyPayments,
    pendingInvoices,
    activeVehicles,
    todayPickups,
    monthlyExpenses,
    overdueInvoices,
    recentPayments,
    notifications,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { status: "ACTIVE" } }),
    prisma.payment.aggregate({
      where: { paidAt: { gte: startOfMonth, lte: endOfMonth } },
      _sum: { amount: true },
    }),
    prisma.invoice.aggregate({
      where: { status: "PENDING" },
      _sum: { amount: true },
    }),
    prisma.vehicle.count({ where: { isActive: true } }),
    prisma.pickup.count({
      where: { date: { gte: new Date(now.setHours(0, 0, 0, 0)), lte: new Date(now.setHours(23, 59, 59, 999)) } },
    }),
    prisma.expense.aggregate({
      where: { expenseDate: { gte: startOfMonth, lte: endOfMonth } },
      _sum: { amount: true },
    }),
    prisma.invoice.count({ where: { status: "OVERDUE" } }),
    prisma.payment.findMany({
      take: 5,
      orderBy: { paidAt: "desc" },
      include: { customer: { select: { parentName: true } } },
    }),
    prisma.notification.count({ where: { isRead: false } }),
  ]);

  const collected = monthlyPayments._sum.amount || 0;
  const expenses = monthlyExpenses._sum.amount || 0;

  return NextResponse.json({
    totalCustomers,
    activeCustomers,
    monthlyCollected: collected,
    outstanding: pendingInvoices._sum.amount || 0,
    activeVehicles,
    todayPickups,
    monthlyProfit: collected - expenses,
    overdueInvoices,
    recentPayments,
    unreadNotifications: notifications,
  });
}
