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
import { Plus, Pencil, MapPin } from "lucide-react";

interface Route {
  id: string; name: string; description?: string; isActive: boolean;
  driver?: { fullName: string }; vehicle?: { plateNumber: string };
  schools: Array<{ id: string; name: string }>;
  _count: { customers: number; pickups: number };
}

export default function RoutesPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [drivers, setDrivers] = useState<Array<{ id: string; fullName: string }>>([]);
  const [vehicles, setVehicles] = useState<Array<{ id: string; plateNumber: string }>>([]);
  const [schools, setSchools] = useState<Array<{ id: string; name: string }>>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Route | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", driverId: "", vehicleId: "", isActive: true });
  const [selectedSchools, setSelectedSchools] = useState<string[]>([]);

  const load = () => fetch("/api/routes").then(r => r.json()).then(setRoutes);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    fetch("/api/drivers").then(r => r.json()).then(setDrivers);
    fetch("/api/vehicles").then(r => r.json()).then(setVehicles);
    fetch("/api/schools").then(r => r.json()).then(setSchools);
  }, []);

  function openAdd() { setEditing(null); setForm({ name: "", description: "", driverId: "", vehicleId: "", isActive: true }); setSelectedSchools([]); setOpen(true); }
  function openEdit(r: Route) {
    setEditing(r);
    setForm({ name: r.name, description: r.description || "", driverId: r.driver ? "" : "", vehicleId: r.vehicle ? "" : "", isActive: r.isActive });
    setSelectedSchools(r.schools.map(s => s.id));
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const url = editing ? `/api/routes/${editing.id}` : "/api/routes";
    await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, schoolIds: selectedSchools }) });
    setLoading(false);
    setOpen(false);
    load();
  }

  function toggleSchool(id: string) {
    setSelectedSchools(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  }

  return (
    <div>
      <Header title="Routes" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex justify-end">
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" />Add Route</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route Name</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Schools</TableHead>
                  <TableHead>Customers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routes.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No routes yet</TableCell></TableRow>}
                {routes.map(r => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        <div>
                          <p className="font-medium">{r.name}</p>
                          {r.description && <p className="text-xs text-muted-foreground">{r.description}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{r.driver?.fullName || <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                    <TableCell className="text-sm font-mono">{r.vehicle?.plateNumber || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {r.schools.map(s => <Badge key={s.id} variant="secondary" className="text-xs">{s.name}</Badge>)}
                        {r.schools.length === 0 && <span className="text-muted-foreground text-sm">—</span>}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline">{r._count.customers}</Badge></TableCell>
                    <TableCell><Badge variant={r.isActive ? "success" : "secondary"}>{r.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => openEdit(r)}><Pencil className="w-4 h-4" /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "Edit Route" : "Add Route"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Route Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Driver</Label>
                <Select value={form.driverId} onValueChange={v => setForm(f => ({ ...f, driverId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign driver" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {drivers.map(d => <SelectItem key={d.id} value={d.id}>{d.fullName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vehicle</Label>
                <Select value={form.vehicleId} onValueChange={v => setForm(f => ({ ...f, vehicleId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign vehicle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.plateNumber}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Schools Covered</Label>
              <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-10">
                {schools.map(s => (
                  <button key={s.id} type="button" onClick={() => toggleSchool(s.id)}
                    className={`text-xs px-2 py-1 rounded-full border transition-colors ${selectedSchools.includes(s.id) ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted"}`}
                  >{s.name}</button>
                ))}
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
