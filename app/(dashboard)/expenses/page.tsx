"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const CATEGORIES = ["FUEL", "SALARY", "REPAIRS", "INSURANCE", "AIRTIME", "MARKETING", "OFFICE", "OTHER"];
const COLORS = ["#3b82f6","#f59e0b","#ef4444","#8b5cf6","#10b981","#f97316","#64748b","#06b6d4"];

interface Expense {
  id: string; category: string; description: string; amount: number;
  expenseDate: string; receiptUrl?: string;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(false);
  const now = new Date();
  const [form, setForm] = useState({
    category: "FUEL", description: "", amount: 0,
    expenseDate: now.toISOString().split("T")[0],
  });

  const load = () => {
    const p = new URLSearchParams();
    if (categoryFilter !== "ALL") p.set("category", categoryFilter);
    p.set("month", (now.getMonth() + 1).toString());
    p.set("year", now.getFullYear().toString());
    fetch(`/api/expenses?${p}`).then(r => r.json()).then(setExpenses);
  };

  useEffect(() => { load(); }, [categoryFilter]);

  function openAdd() { setEditing(null); setForm({ category: "FUEL", description: "", amount: 0, expenseDate: now.toISOString().split("T")[0] }); setOpen(true); }
  function openEdit(e: Expense) { setEditing(e); setForm({ category: e.category, description: e.description, amount: e.amount, expenseDate: e.expenseDate.split("T")[0] }); setOpen(true); }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setLoading(true);
    const url = editing ? `/api/expenses/${editing.id}` : "/api/expenses";
    await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, expenseDate: new Date(form.expenseDate) }) });
    setLoading(false);
    setOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete expense?")) return;
    await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    load();
  }

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = CATEGORIES.map((cat, i) => ({
    name: cat, value: expenses.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0), color: COLORS[i],
  })).filter(c => c.value > 0);

  return (
    <div>
      <Header title="Expenses" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Month Total</p><p className="text-2xl font-bold text-red-600">{formatCurrency(total)}</p></CardContent></Card>
          {byCategory.slice(0, 3).map(c => (
            <Card key={c.name}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{c.name}</p><p className="text-xl font-bold">{formatCurrency(c.value)}</p></CardContent></Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Breakdown</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                    {byCategory.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardContent className="p-0">
              <div className="flex gap-3 p-4">
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Categories</SelectItem>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button onClick={openAdd} className="ml-auto"><Plus className="w-4 h-4 mr-2" />Add Expense</Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No expenses this month</TableCell></TableRow>}
                  {expenses.map(e => (
                    <TableRow key={e.id}>
                      <TableCell><Badge variant="secondary">{e.category}</Badge></TableCell>
                      <TableCell className="text-sm">{e.description}</TableCell>
                      <TableCell className="font-semibold text-red-600">{formatCurrency(e.amount)}</TableCell>
                      <TableCell className="text-sm">{formatDate(e.expenseDate)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(e)}><Pencil className="w-4 h-4" /></Button>
                          <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(e.id)}><Trash2 className="w-4 h-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount (ZMW) *</Label>
                <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={form.expenseDate} onChange={e => setForm(f => ({ ...f, expenseDate: e.target.value }))} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{editing ? "Update" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
