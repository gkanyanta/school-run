"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, FileText, Loader2, Zap } from "lucide-react";
import { formatCurrency, formatDate, getMonthName } from "@/lib/utils";

interface Invoice {
  id: string; invoiceNo: string; amount: number; dueDate: string; status: string;
  month: number; year: number; customer: { parentName: string; phone: string; students: Array<{ name: string; school?: { name: string } }> };
  payments: Array<{ amount: number }>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
    PAID: "success", PENDING: "warning", OVERDUE: "destructive", CANCELLED: "secondary"
  };
  return <Badge variant={map[status] || "secondary"}>{status}</Badge>;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; parentName: string; monthlyFee: number }>>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const now = new Date();

  const [form, setForm] = useState({
    customerId: "", amount: 0, dueDate: "", month: now.getMonth() + 1, year: now.getFullYear(), notes: "",
  });
  const [bulkForm, setBulkForm] = useState({
    month: now.getMonth() + 1, year: now.getFullYear(),
    dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 5).toISOString().split("T")[0],
  });

  const load = () => {
    const p = new URLSearchParams();
    if (statusFilter !== "ALL") p.set("status", statusFilter);
    fetch(`/api/invoices?${p}`).then(r => r.json()).then(setInvoices);
  };

  useEffect(() => { load(); }, [statusFilter]);
  useEffect(() => { fetch("/api/customers").then(r => r.json()).then(setCustomers); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, dueDate: new Date(form.dueDate) }) });
    setLoading(false);
    setOpen(false);
    load();
  }

  async function handleBulk(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/invoices/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bulkForm) });
    const data = await res.json();
    setLoading(false);
    setBulkOpen(false);
    alert(`Created ${data.created} invoices`);
    load();
  }

  async function markPaid(id: string) {
    await fetch(`/api/invoices/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "PAID", paidDate: new Date() }) });
    load();
  }

  return (
    <div>
      <Header title="Invoices" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="OVERDUE">Overdue</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setBulkOpen(true)}><Zap className="w-4 h-4 mr-2" />Bulk Generate</Button>
            <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />New Invoice</Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No invoices found</TableCell></TableRow>
                )}
                {invoices.map(inv => {
                  const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
                  return (
                    <TableRow key={inv.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-400" />
                          <span className="font-mono text-sm">{inv.invoiceNo}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{inv.customer.parentName}</p>
                          <p className="text-xs text-muted-foreground">{inv.customer.students.map(s => s.name).join(", ")}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{getMonthName(inv.month)} {inv.year}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-semibold">{formatCurrency(inv.amount)}</p>
                          {paid > 0 && paid < inv.amount && <p className="text-xs text-muted-foreground">Paid: {formatCurrency(paid)}</p>}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(inv.dueDate)}</TableCell>
                      <TableCell><StatusBadge status={inv.status} /></TableCell>
                      <TableCell>
                        {inv.status !== "PAID" && (
                          <Button size="sm" variant="outline" onClick={() => markPaid(inv.id)}>Mark Paid</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Invoice</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select value={form.customerId} onValueChange={v => {
                const c = customers.find(c => c.id === v);
                setForm(f => ({ ...f, customerId: v, amount: c?.monthlyFee || 0 }));
              }}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.parentName}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (ZMW) *</Label>
                <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} required />
              </div>
              <div className="space-y-2">
                <Label>Due Date *</Label>
                <Input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Month</Label>
                <Select value={form.month.toString()} onValueChange={v => setForm(f => ({ ...f, month: parseInt(v) }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Array.from({ length: 12 }, (_, i) => <SelectItem key={i+1} value={(i+1).toString()}>{getMonthName(i+1)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Input type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: parseInt(e.target.value) }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Bulk Generate Invoices</DialogTitle></DialogHeader>
          <form onSubmit={handleBulk} className="space-y-4">
            <p className="text-sm text-muted-foreground">Generate invoices for all active customers for a specific month.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Month</Label>
                <Select value={bulkForm.month.toString()} onValueChange={v => setBulkForm(f => ({ ...f, month: parseInt(v) }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Array.from({ length: 12 }, (_, i) => <SelectItem key={i+1} value={(i+1).toString()}>{getMonthName(i+1)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Input type="number" value={bulkForm.year} onChange={e => setBulkForm(f => ({ ...f, year: parseInt(e.target.value) }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input type="date" value={bulkForm.dueDate} onChange={e => setBulkForm(f => ({ ...f, dueDate: e.target.value }))} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Generate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
