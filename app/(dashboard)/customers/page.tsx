"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Pencil, Trash2, Eye, Phone, User } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Student { id?: string; name: string; grade: string; schoolId: string }
interface Customer {
  id: string; parentName: string; phone: string; email?: string;
  pickupAddress: string; dropoffAddress: string; monthlyFee: number;
  status: string; notes?: string; routeId?: string;
  students: Array<{ id: string; name: string; grade?: string; school?: { name: string } }>;
  route?: { name: string };
}

const emptyCustomer = {
  parentName: "", phone: "", email: "", pickupAddress: "", dropoffAddress: "",
  monthlyFee: 0, status: "ACTIVE", notes: "", routeId: "",
};

function StatusBadge({ status }: { status: string }) {
  const v = status === "ACTIVE" ? "success" : status === "SUSPENDED" ? "warning" : "secondary";
  return <Badge variant={v as "success" | "warning" | "secondary"}>{status}</Badge>;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [routes, setRoutes] = useState<Array<{ id: string; name: string }>>([]);
  const [schools, setSchools] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState(emptyCustomer);
  const [students, setStudents] = useState<Student[]>([{ name: "", grade: "", schoolId: "" }]);
  const [loading, setLoading] = useState(false);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);

  const load = () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    fetch(`/api/customers?${params}`).then(r => r.json()).then(setCustomers);
  };

  useEffect(() => { load(); }, [search, statusFilter]);
  useEffect(() => {
    fetch("/api/routes").then(r => r.json()).then(setRoutes);
    fetch("/api/schools").then(r => r.json()).then(setSchools);
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(emptyCustomer);
    setStudents([{ name: "", grade: "", schoolId: "" }]);
    setOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setForm({
      parentName: c.parentName, phone: c.phone, email: c.email || "",
      pickupAddress: c.pickupAddress, dropoffAddress: c.dropoffAddress,
      monthlyFee: c.monthlyFee, status: c.status, notes: c.notes || "",
      routeId: c.routeId || "",
    });
    setStudents(c.students.map(s => ({ name: s.name, grade: s.grade || "", schoolId: "" })));
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const payload = { ...form, students: students.filter(s => s.name) };

    const url = editing ? `/api/customers/${editing.id}` : "/api/customers";
    const method = editing ? "PUT" : "POST";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });

    setLoading(false);
    setOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this customer?")) return;
    await fetch(`/api/customers/${id}`, { method: "DELETE" });
    load();
  }

  async function viewDetail(id: string) {
    const res = await fetch(`/api/customers/${id}`);
    setViewCustomer(await res.json());
  }

  return (
    <div>
      <Header title="Customers" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex gap-2 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input placeholder="Search customers..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add Customer</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parent Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Monthly Fee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No customers found</TableCell></TableRow>
                )}
                {customers.map(c => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="w-4 h-4 text-blue-600" />
                        </div>
                        <span className="font-medium">{c.parentName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Phone className="w-3 h-3" /> {c.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      {c.students.map(s => (
                        <div key={s.id} className="text-sm">{s.name}{s.school ? ` — ${s.school.name}` : ""}</div>
                      ))}
                    </TableCell>
                    <TableCell>{c.route?.name || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="font-semibold">{formatCurrency(c.monthlyFee)}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button size="icon" variant="ghost" onClick={() => viewDetail(c.id)}><Eye className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => openEdit(c)}><Pencil className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(c.id)}><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Customer" : "Add New Customer"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Parent Name *</Label>
                <Input value={form.parentName} onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Phone *</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Monthly Fee (ZMW) *</Label>
                <Input type="number" value={form.monthlyFee} onChange={e => setForm(f => ({ ...f, monthlyFee: parseFloat(e.target.value) }))} required />
              </div>
              <div className="space-y-2">
                <Label>Pickup Address *</Label>
                <Input value={form.pickupAddress} onChange={e => setForm(f => ({ ...f, pickupAddress: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Drop-off Address *</Label>
                <Input value={form.dropoffAddress} onChange={e => setForm(f => ({ ...f, dropoffAddress: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Route</Label>
                <Select value={form.routeId} onValueChange={v => setForm(f => ({ ...f, routeId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select route" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {routes.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Students</Label>
                <Button type="button" size="sm" variant="outline" onClick={() => setStudents(s => [...s, { name: "", grade: "", schoolId: "" }])}>
                  <Plus className="w-3 h-3 mr-1" /> Add Student
                </Button>
              </div>
              {students.map((s, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input placeholder="Student name" value={s.name} onChange={e => setStudents(prev => prev.map((p, j) => j === i ? { ...p, name: e.target.value } : p))} />
                  <Input placeholder="Grade" value={s.grade} onChange={e => setStudents(prev => prev.map((p, j) => j === i ? { ...p, grade: e.target.value } : p))} />
                  <Select value={s.schoolId} onValueChange={v => setStudents(prev => prev.map((p, j) => j === i ? { ...p, schoolId: v } : p))}>
                    <SelectTrigger><SelectValue placeholder="School" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No school</SelectItem>
                      {schools.map(sc => <SelectItem key={sc.id} value={sc.id}>{sc.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : editing ? "Update" : "Add Customer"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewCustomer} onOpenChange={() => setViewCustomer(null)}>
        {viewCustomer && (
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Customer Details — {viewCustomer.parentName}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Phone:</span> {viewCustomer.phone}</div>
                <div><span className="text-muted-foreground">Email:</span> {viewCustomer.email || "—"}</div>
                <div><span className="text-muted-foreground">Status:</span> <StatusBadge status={viewCustomer.status} /></div>
                <div><span className="text-muted-foreground">Monthly Fee:</span> <strong>{formatCurrency(viewCustomer.monthlyFee)}</strong></div>
                <div className="col-span-2"><span className="text-muted-foreground">Pickup:</span> {viewCustomer.pickupAddress}</div>
                <div className="col-span-2"><span className="text-muted-foreground">Drop-off:</span> {viewCustomer.dropoffAddress}</div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Students</h4>
                {viewCustomer.students.map(s => (
                  <div key={s.id} className="text-sm py-1 border-b">{s.name} — Grade {s.grade || "N/A"} — {s.school?.name || "No school"}</div>
                ))}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
