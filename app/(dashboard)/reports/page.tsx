"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from "recharts";
import { formatCurrency, formatDate, getMonthName } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

const COLORS = ["#3b82f6","#f59e0b","#ef4444","#8b5cf6","#10b981","#f97316","#64748b","#06b6d4"];

export default function ReportsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [monthly, setMonthly] = useState<Array<{ month: number; revenue: number; expenses: number; profit: number }>>([]);
  const [expenses, setExpenses] = useState<Array<{ category: string; amount: number }>>([]);
  const [outstanding, setOutstanding] = useState<Array<{ id: string; invoiceNo: string; amount: number; dueDate: string; customer: { parentName: string; phone: string }; payments: Array<{ amount: number }> }>>([]);

  useEffect(() => {
    fetch(`/api/reports?type=monthly&year=${year}`).then(r => r.json()).then(setMonthly);
    fetch(`/api/reports?type=expenses&year=${year}`).then(r => r.json()).then(setExpenses);
    fetch(`/api/reports?type=outstanding`).then(r => r.json()).then(setOutstanding);
  }, [year]);

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const chartData = monthly.map(m => ({ month: months[m.month - 1], revenue: m.revenue, expenses: m.expenses, profit: m.profit }));
  const totalRevenue = monthly.reduce((s, m) => s + m.revenue, 0);
  const totalExpenses = monthly.reduce((s, m) => s + m.expenses, 0);
  const totalProfit = totalRevenue - totalExpenses;
  const totalOutstanding = outstanding.reduce((s, i) => s + i.amount - i.payments.reduce((ps, p) => ps + p.amount, 0), 0);

  return (
    <div>
      <Header title="Reports" />
      <div className="p-3 sm:p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Label>Year:</Label>
          <Input type="number" value={year} onChange={e => setYear(parseInt(e.target.value))} className="w-24" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Revenue</p>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(totalRevenue)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Net Profit</p>
            <div className="flex items-center gap-2">
              <p className={`text-2xl font-bold ${totalProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(totalProfit)}</p>
              {totalProfit >= 0 ? <TrendingUp className="w-5 h-5 text-emerald-600" /> : <TrendingDown className="w-5 h-5 text-red-600" />}
            </div>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Outstanding</p>
            <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalOutstanding)}</p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="pl">
          <TabsList>
            <TabsTrigger value="pl">Profit & Loss</TabsTrigger>
            <TabsTrigger value="expenses">Expense Breakdown</TabsTrigger>
            <TabsTrigger value="outstanding">Outstanding Payments</TabsTrigger>
          </TabsList>

          <TabsContent value="pl" className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Monthly Revenue & Expenses — {year}</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={v => `K${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    <Bar dataKey="revenue" fill="#22c55e" name="Revenue" radius={[4,4,0,0]} />
                    <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Monthly Profit — {year}</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={v => `K${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    <Line type="monotone" dataKey="profit" stroke="#8b5cf6" strokeWidth={2} name="Profit" dot />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Expenses</TableHead>
                      <TableHead>Profit</TableHead>
                      <TableHead>Margin %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthly.map(m => (
                      <TableRow key={m.month}>
                        <TableCell className="font-medium">{getMonthName(m.month)}</TableCell>
                        <TableCell className="text-green-600">{formatCurrency(m.revenue)}</TableCell>
                        <TableCell className="text-red-600">{formatCurrency(m.expenses)}</TableCell>
                        <TableCell className={m.profit >= 0 ? "text-emerald-600 font-semibold" : "text-red-600 font-semibold"}>{formatCurrency(m.profit)}</TableCell>
                        <TableCell>{m.revenue > 0 ? `${((m.profit / m.revenue) * 100).toFixed(1)}%` : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="expenses">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle>Expense Distribution</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={expenses.filter(e => e.amount > 0)} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                        {expenses.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-0 pt-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Category</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenses.sort((a, b) => b.amount - a.amount).map((e, i) => (
                        <TableRow key={e.category}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                              {e.category}
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">{formatCurrency(e.amount)}</TableCell>
                          <TableCell>{totalExpenses > 0 ? `${((e.amount / totalExpenses) * 100).toFixed(1)}%` : "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="outstanding">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {outstanding.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-green-600 font-medium">No outstanding invoices</TableCell></TableRow>}
                    {outstanding.map(inv => {
                      const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
                      const balance = inv.amount - paid;
                      const isOverdue = new Date(inv.dueDate) < new Date();
                      return (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono text-sm">{inv.invoiceNo}</TableCell>
                          <TableCell className="font-medium">{inv.customer.parentName}</TableCell>
                          <TableCell className="text-sm">{inv.customer.phone}</TableCell>
                          <TableCell>{formatCurrency(inv.amount)}</TableCell>
                          <TableCell className="text-green-600">{formatCurrency(paid)}</TableCell>
                          <TableCell className="font-semibold text-red-600">{formatCurrency(balance)}</TableCell>
                          <TableCell className="text-sm">{formatDate(inv.dueDate)}</TableCell>
                          <TableCell><Badge variant={isOverdue ? "destructive" : "warning"}>{isOverdue ? "OVERDUE" : "PENDING"}</Badge></TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
