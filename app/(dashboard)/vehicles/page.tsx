"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, AlertTriangle, Bus } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Vehicle {
  id: string; plateNumber: string; model: string; capacity: number;
  insuranceExpiry?: string; roadTaxExpiry?: string;
  lastService?: string; nextService?: string; isActive: boolean;
  drivers: Array<{ fullName: string }>;
  _count: { fuelLogs: number; maintenanceLogs: number };
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    plateNumber: "", model: "", capacity: 14,
    insuranceExpiry: "", roadTaxExpiry: "", lastService: "", nextService: "",
  });

  const load = () => fetch("/api/vehicles").then(r => r.json()).then(setVehicles);
  useEffect(() => { load(); }, []);

  function openAdd() { setEditing(null); setForm({ plateNumber: "", model: "", capacity: 14, insuranceExpiry: "", roadTaxExpiry: "", lastService: "", nextService: "" }); setOpen(true); }
  function openEdit(v: Vehicle) {
    setEditing(v);
    setForm({ plateNumber: v.plateNumber, model: v.model, capacity: v.capacity, insuranceExpiry: v.insuranceExpiry ? v.insuranceExpiry.split("T")[0] : "", roadTaxExpiry: v.roadTaxExpiry ? v.roadTaxExpiry.split("T")[0] : "", lastService: v.lastService ? v.lastService.split("T")[0] : "", nextService: v.nextService ? v.nextService.split("T")[0] : "" });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const url = editing ? `/api/vehicles/${editing.id}` : "/api/vehicles";
    await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setLoading(false);
    setOpen(false);
    load();
  }

  function daysUntil(dateStr?: string) {
    if (!dateStr) return null;
    return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }

  function ExpiryCell({ date }: { date?: string }) {
    const days = daysUntil(date);
    if (!date) return <span className="text-muted-foreground">—</span>;
    if (days !== null && days < 0) return <div className="flex items-center gap-1 text-red-500"><AlertTriangle className="w-3 h-3" />{formatDate(date)} <Badge variant="destructive" className="text-xs">Expired</Badge></div>;
    if (days !== null && days <= 30) return <div className="flex items-center gap-1 text-yellow-600"><AlertTriangle className="w-3 h-3" />{formatDate(date)} <Badge variant="warning" className="text-xs">{days}d left</Badge></div>;
    return <span className="text-sm">{formatDate(date)}</span>;
  }

  return (
    <div>
      <Header title="Vehicles" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Vehicles</p><p className="text-2xl font-bold">{vehicles.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Active</p><p className="text-2xl font-bold text-green-600">{vehicles.filter(v => v.isActive).length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Capacity</p><p className="text-2xl font-bold">{vehicles.reduce((s, v) => s + v.capacity, 0)} seats</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Expiring Soon</p><p className="text-2xl font-bold text-yellow-600">{vehicles.filter(v => { const d1 = daysUntil(v.insuranceExpiry); const d2 = daysUntil(v.roadTaxExpiry); return (d1 !== null && d1 <= 30) || (d2 !== null && d2 <= 30); }).length}</p></CardContent></Card>
        </div>

        <div className="flex justify-end">
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add Vehicle</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plate / Model</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Insurance Expiry</TableHead>
                  <TableHead>Road Tax Expiry</TableHead>
                  <TableHead>Next Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No vehicles yet</TableCell></TableRow>}
                {vehicles.map(v => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-slate-100 rounded flex items-center justify-center">
                          <Bus className="w-4 h-4 text-slate-600" />
                        </div>
                        <div>
                          <p className="font-mono font-semibold text-sm">{v.plateNumber}</p>
                          <p className="text-xs text-muted-foreground">{v.model}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{v.capacity} seats</TableCell>
                    <TableCell className="text-sm">{v.drivers[0]?.fullName || <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                    <TableCell><ExpiryCell date={v.insuranceExpiry} /></TableCell>
                    <TableCell><ExpiryCell date={v.roadTaxExpiry} /></TableCell>
                    <TableCell><ExpiryCell date={v.nextService} /></TableCell>
                    <TableCell><Badge variant={v.isActive ? "success" : "secondary"}>{v.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => openEdit(v)}><Pencil className="w-4 h-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Plate Number *</Label>
                <Input value={form.plateNumber} onChange={e => setForm(f => ({ ...f, plateNumber: e.target.value }))} required placeholder="e.g. BAA 1234" />
              </div>
              <div className="space-y-2">
                <Label>Model *</Label>
                <Input value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} required placeholder="e.g. Toyota Hiace" />
              </div>
              <div className="space-y-2">
                <Label>Capacity *</Label>
                <Input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: parseInt(e.target.value) }))} required />
              </div>
              <div className="space-y-2">
                <Label>Insurance Expiry</Label>
                <Input type="date" value={form.insuranceExpiry} onChange={e => setForm(f => ({ ...f, insuranceExpiry: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Road Tax Expiry</Label>
                <Input type="date" value={form.roadTaxExpiry} onChange={e => setForm(f => ({ ...f, roadTaxExpiry: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Last Service</Label>
                <Input type="date" value={form.lastService} onChange={e => setForm(f => ({ ...f, lastService: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Next Service</Label>
                <Input type="date" value={form.nextService} onChange={e => setForm(f => ({ ...f, nextService: e.target.value }))} />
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
