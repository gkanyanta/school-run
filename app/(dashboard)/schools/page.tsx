"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, School } from "lucide-react";

interface SchoolData {
  id: string; name: string; contactPerson?: string; phone?: string;
  address?: string; commissionPct: number; isActive: boolean;
  _count: { students: number; referrals: number };
  referrals: Array<{ commission: number; paid: boolean }>;
}

export default function SchoolsPage() {
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolData | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", contactPerson: "", phone: "", address: "", commissionPct: 0 });

  const load = () => fetch("/api/schools").then(r => r.json()).then(setSchools);
  useEffect(() => { load(); }, []);

  function openAdd() { setEditing(null); setForm({ name: "", contactPerson: "", phone: "", address: "", commissionPct: 0 }); setOpen(true); }
  function openEdit(s: SchoolData) { setEditing(s); setForm({ name: s.name, contactPerson: s.contactPerson || "", phone: s.phone || "", address: s.address || "", commissionPct: s.commissionPct }); setOpen(true); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const url = editing ? `/api/schools/${editing.id}` : "/api/schools";
    await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setLoading(false);
    setOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this school?")) return;
    await fetch(`/api/schools/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <Header title="Schools & Partnerships" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex justify-end">
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add School</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>School Name</TableHead>
                  <TableHead>Contact Person</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Commission %</TableHead>
                  <TableHead>Pending Commission</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No schools yet</TableCell></TableRow>}
                {schools.map(s => {
                  const pendingComm = s.referrals.filter(r => !r.paid).reduce((sum, r) => sum + r.commission, 0);
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <School className="w-4 h-4 text-purple-500" />
                          <span className="font-medium">{s.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{s.contactPerson || "—"}</TableCell>
                      <TableCell className="text-sm">{s.phone || "—"}</TableCell>
                      <TableCell className="text-sm">{s._count.students}</TableCell>
                      <TableCell className="text-sm">{s.commissionPct}%</TableCell>
                      <TableCell className="text-sm font-semibold text-amber-600">ZMW {pendingComm.toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(s)}><Pencil className="w-4 h-4" /></Button>
                          <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(s.id)}><Trash2 className="w-4 h-4" /></Button>
                        </div>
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
          <DialogHeader><DialogTitle>{editing ? "Edit School" : "Add School"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>School Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Contact Person</Label>
                <Input value={form.contactPerson} onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Commission % </Label>
                <Input type="number" step="0.1" value={form.commissionPct} onChange={e => setForm(f => ({ ...f, commissionPct: parseFloat(e.target.value) }))} />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : editing ? "Update" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
