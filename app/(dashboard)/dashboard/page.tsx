"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, TrendingUp, Car, CalendarCheck, AlertCircle, TrendingDown } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface DashboardData {
  totalCustomers: number;
  activeCustomers: number;
  monthlyCollected: number;
  outstanding: number;
  activeVehicles: number;
  todayPickups: number;
  monthlyProfit: number;
  overdueInvoices: number;
  recentPayments: Array<{ id: string; amount: number; method: string; paidAt: string; customer: { parentName: string } }>;
  unreadNotifications: number;
}

function StatCard({ title, value, subtitle, icon: Icon, color }: {
  title: string; value: string; subtitle?: string; icon: React.ElementType; color: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className={`p-3 rounded-full ${color}`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [chartData, setChartData] = useState<Array<{ month: string; revenue: number; expenses: number }>>([]);

  useEffect(() => {
    fetch("/api/dashboard").then(r => r.json()).then(setData);
    const year = new Date().getFullYear();
    fetch(`/api/reports?type=monthly&year=${year}`).then(r => r.json()).then((d) => {
      const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      setChartData(d.map((item: { month: number; revenue: number; expenses: number }) => ({
        month: months[item.month - 1],
        revenue: item.revenue,
        expenses: item.expenses,
      })));
    });
  }, []);

  if (!data) return (
    <div>
      <Header title="Dashboard" />
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <Card key={i}><CardContent className="p-6"><div className="h-16 bg-slate-100 animate-pulse rounded" /></CardContent></Card>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      <Header title="Dashboard" />
      <div className="p-3 sm:p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Customers" value={data.totalCustomers.toString()} subtitle={`${data.activeCustomers} active`} icon={Users} color="bg-blue-500" />
          <StatCard title="Monthly Collected" value={formatCurrency(data.monthlyCollected)} subtitle="This month" icon={DollarSign} color="bg-green-500" />
          <StatCard title="Outstanding" value={formatCurrency(data.outstanding)} subtitle={`${data.overdueInvoices} overdue`} icon={AlertCircle} color="bg-red-500" />
          <StatCard title="Monthly Profit" value={formatCurrency(data.monthlyProfit)} subtitle="Revenue - Expenses" icon={TrendingUp} color={data.monthlyProfit >= 0 ? "bg-emerald-500" : "bg-rose-500"} />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard title="Active Vehicles" value={data.activeVehicles.toString()} subtitle="In service" icon={Car} color="bg-purple-500" />
          <StatCard title="Today's Pickups" value={data.todayPickups.toString()} subtitle="Scheduled today" icon={CalendarCheck} color="bg-orange-500" />
          <StatCard title="Notifications" value={data.unreadNotifications.toString()} subtitle="Unread alerts" icon={AlertCircle} color="bg-yellow-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Revenue vs Expenses ({new Date().getFullYear()})</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `K${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                  <Bar dataKey="revenue" fill="#22c55e" name="Revenue" radius={[4,4,0,0]} />
                  <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent Payments</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.recentPayments.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No payments yet</p>
              )}
              {data.recentPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{p.customer.parentName}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(p.paidAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">{formatCurrency(p.amount)}</p>
                    <Badge variant="outline" className="text-xs">{p.method}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
