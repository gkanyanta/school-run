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
import { Plus, Pencil, Loader2, Car, AlertTriangle } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Driver {
  id: string; fullName: string; nrcId?: string; phone: string;
  licenseNumber?: string; licenseExpiry?: string; vehicleId?: string;
  isActive: boolean; vehicle?: { plateNumber: string; model: string };
  routes: Array<{ id: string; name: string }>;
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Array<{ id: string; plateNumber: string; model: string }>>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: "", nrcId: "", phone: "", licenseNumber: "", licenseExpiry: "", vehicleId: "", isActive: true,
  });

  const load = () => fetch("/api/drivers").then(r => r.json()).then(setDrivers);

  useEffect(() => { load(); }, []);
  useEffect(() => { fetch("/api/vehicles").then(r => r.json()).then(setVehicles); }, []);

  function openAdd() { setEditing(null); setForm({ fullName: "", nrcId: "", phone: "", licenseNumber: "", licenseExpiry: "", vehicleId: "", isActive: true }); setOpen(true); }
  function openEdit(d: Driver) {
    setEditing(d);
    setForm({ fullName: d.fullName, nrcId: d.nrcId || "", phone: d.phone, licenseNumber: d.licenseNumber || "", licenseExpiry: d.licenseExpiry ? d.licenseExpiry.split("T")[0] : "", vehicleId: d.vehicleId || "", isActive: d.isActive });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const url = editing ? `/api/drivers/${editing.id}` : "/api/drivers";
    await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setLoading(false);
    setOpen(false);
    load();
  }

  function isExpiringSoon(dateStr?: string) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const diff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return diff <= 30 && diff >= 0;
  }

  function isExpired(dateStr?: string) {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  }

  return (
    <div>
      <Header title="Drivers" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex justify-end">
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add Driver</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>NRC/ID</TableHead>
                  <TableHead>License</TableHead>
                  <TableHead>License Expiry</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Routes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No drivers yet</TableCell></TableRow>
                )}
                {drivers.map(d => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                          <Car className="w-4 h-4 text-slate-600" />
                        </div>
                        <span className="font-medium">{d.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{d.phone}</TableCell>
                    <TableCell className="text-sm">{d.nrcId || "—"}</TableCell>
                    <TableCell className="text-sm font-mono">{d.licenseNumber || "—"}</TableCell>
                    <TableCell>
                      {d.licenseExpiry ? (
                        <div className="flex items-center gap-1">
                          {(isExpired(d.licenseExpiry) || isExpiringSoon(d.licenseExpiry)) && <AlertTriangle className="w-4 h-4 text-yellow-500" />}
                          <span className={`text-sm ${isExpired(d.licenseExpiry) ? "text-red-500" : isExpiringSoon(d.licenseExpiry) ? "text-yellow-600" : ""}`}>
                            {formatDate(d.licenseExpiry)}
                          </span>
                        </div>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-sm">{d.vehicle ? `${d.vehicle.plateNumber} — ${d.vehicle.model}` : <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                    <TableCell className="text-sm">{d.routes.map(r => r.name).join(", ") || <span className="text-muted-foreground">None</span>}</TableCell>
                    <TableCell><Badge variant={d.isActive ? "success" : "secondary"}>{d.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => openEdit(d)}><Pencil className="w-4 h-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Driver" : "Add Driver"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Full Name *</Label>
                <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Phone *</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>NRC / ID Number</Label>
                <Input value={form.nrcId} onChange={e => setForm(f => ({ ...f, nrcId: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>License Number</Label>
                <Input value={form.licenseNumber} onChange={e => setForm(f => ({ ...f, licenseNumber: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>License Expiry</Label>
                <Input type="date" value={form.licenseExpiry} onChange={e => setForm(f => ({ ...f, licenseExpiry: e.target.value }))} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Assign Vehicle</Label>
                <Select value={form.vehicleId} onValueChange={v => setForm(f => ({ ...f, vehicleId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No vehicle</SelectItem>
                    {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.plateNumber} — {v.model}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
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
