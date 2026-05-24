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
import { Plus, Pencil, Shield, UserX } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface User {
  id: string; name: string; email: string; role: string;
  isActive: boolean; createdAt: string;
}

const ROLES = ["ADMIN", "ACCOUNTANT", "OPERATIONS", "DRIVER"];
const roleBadge: Record<string, "default" | "secondary" | "success" | "warning"> = {
  ADMIN: "default", ACCOUNTANT: "success", OPERATIONS: "warning", DRIVER: "secondary",
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "DRIVER", isActive: true });

  const load = () => fetch("/api/users").then(r => r.json()).then(d => { if (Array.isArray(d)) setUsers(d); });
  useEffect(() => { load(); }, []);

  function openAdd() { setEditing(null); setForm({ name: "", email: "", password: "", role: "DRIVER", isActive: true }); setOpen(true); }
  function openEdit(u: User) { setEditing(u); setForm({ name: u.name, email: u.email, password: "", role: u.role, isActive: u.isActive }); setOpen(true); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const url = editing ? `/api/users/${editing.id}` : "/api/users";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) { setOpen(false); load(); }
    setLoading(false);
  }

  async function deactivate(id: string) {
    if (!confirm("Deactivate this user?")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <Header title="Users & Access Control" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="w-4 h-4" />
            <span>Role-based access control</span>
          </div>
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add User</Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          {ROLES.map(role => (
            <Card key={role}><CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">{role}</p>
              <p className="text-2xl font-bold">{users.filter(u => u.role === role && u.isActive).length}</p>
            </CardContent></Card>
          ))}
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No users found (admin only)</TableCell></TableRow>}
                {users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-sm">{u.email}</TableCell>
                    <TableCell><Badge variant={roleBadge[u.role]}>{u.role}</Badge></TableCell>
                    <TableCell><Badge variant={u.isActive ? "success" : "secondary"}>{u.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell className="text-sm">{formatDate(u.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(u)}><Pencil className="w-4 h-4" /></Button>
                        {u.isActive && <Button size="icon" variant="ghost" className="text-red-500" onClick={() => deactivate(u.id)}><UserX className="w-4 h-4" /></Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold mb-3">Role Permissions</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              {[
                { role: "ADMIN", perms: ["Full access", "User management", "Delete records", "All reports"] },
                { role: "ACCOUNTANT", perms: ["Billing & invoices", "Payment recording", "Expense entry", "Financial reports"] },
                { role: "OPERATIONS", perms: ["Customer management", "Routes & pickups", "Driver management", "Vehicle tracking"] },
                { role: "DRIVER", perms: ["View own routes", "Update pickup status", "View schedule"] },
              ].map(({ role, perms }) => (
                <div key={role} className="p-3 rounded-lg border">
                  <Badge variant={roleBadge[role]} className="mb-2">{role}</Badge>
                  <ul className="space-y-1">
                    {perms.map(p => <li key={p} className="text-muted-foreground flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full" />{p}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit User" : "Add User"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>{editing ? "New Password (leave blank to keep)" : "Password *"}</Label>
              <Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required={!editing} />
            </div>
            <div className="space-y-2">
              <Label>Role *</Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving..." : editing ? "Update" : "Add User"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
