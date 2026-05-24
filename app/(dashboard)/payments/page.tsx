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
import { Textarea } from "@/components/ui/textarea";
import { Plus, CreditCard, Loader2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Payment {
  id: string; amount: number; method: string; reference?: string;
  notes?: string; paidAt: string;
  customer: { parentName: string; phone: string };
  invoice?: { invoiceNo: string };
}

const methodColors: Record<string, "success" | "warning" | "secondary"> = {
  MOBILE_MONEY: "success", CASH: "warning", BANK_TRANSFER: "secondary",
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; parentName: string }>>([]);
  const [invoices, setInvoices] = useState<Array<{ id: string; invoiceNo: string; amount: number; customerId: string }>>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    customerId: "", invoiceId: "", amount: 0, method: "CASH", reference: "", notes: "", paidAt: new Date().toISOString().split("T")[0],
  });

  const load = () => fetch("/api/payments").then(r => r.json()).then(setPayments);

  useEffect(() => { load(); }, []);
  useEffect(() => {
    fetch("/api/customers").then(r => r.json()).then(setCustomers);
    fetch("/api/invoices?status=PENDING").then(r => r.json()).then(setInvoices);
  }, []);

  const customerInvoices = invoices.filter(i => i.customerId === form.customerId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const payload = { ...form, paidAt: new Date(form.paidAt), invoiceId: form.invoiceId || null };
    await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setLoading(false);
    setOpen(false);
    load();
  }

  const total = payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <Header title="Payments" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Collected</p><p className="text-2xl font-bold text-green-600">{formatCurrency(total)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Records</p><p className="text-2xl font-bold">{payments.length}</p></CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">By Method</p>
            <div className="flex gap-2 mt-1">
              {["CASH","MOBILE_MONEY","BANK_TRANSFER"].map(m => (
                <span key={m} className="text-xs">{m.replace("_"," ")}: {formatCurrency(payments.filter(p=>p.method===m).reduce((s,p)=>s+p.amount,0))}</span>
              ))}
            </div>
          </CardContent></Card>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />Record Payment</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No payments recorded</TableCell></TableRow>
                )}
                {payments.map(p => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-green-500" />
                        <span className="font-medium">{p.customer.parentName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{p.invoice?.invoiceNo || "—"}</TableCell>
                    <TableCell className="font-semibold text-green-600">{formatCurrency(p.amount)}</TableCell>
                    <TableCell><Badge variant={methodColors[p.method] || "secondary"}>{p.method.replace("_", " ")}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.reference || "—"}</TableCell>
                    <TableCell className="text-sm">{formatDate(p.paidAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select value={form.customerId} onValueChange={v => setForm(f => ({ ...f, customerId: v, invoiceId: "" }))}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.parentName}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {form.customerId && (
              <div className="space-y-2">
                <Label>Invoice (optional)</Label>
                <Select value={form.invoiceId} onValueChange={v => {
                  const inv = invoices.find(i => i.id === v);
                  setForm(f => ({ ...f, invoiceId: v, amount: inv?.amount || f.amount }));
                }}>
                  <SelectTrigger><SelectValue placeholder="Link to invoice" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No invoice</SelectItem>
                    {customerInvoices.map(i => <SelectItem key={i.id} value={i.id}>{i.invoiceNo} — {formatCurrency(i.amount)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (ZMW) *</Label>
                <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} required />
              </div>
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={form.paidAt} onChange={e => setForm(f => ({ ...f, paidAt: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Method *</Label>
                <Select value={form.method} onValueChange={v => setForm(f => ({ ...f, method: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reference #</Label>
                <Input value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} placeholder="Transaction ref" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Record</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
