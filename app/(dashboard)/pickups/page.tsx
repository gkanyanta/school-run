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
import { Plus, CalendarCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Pickup {
  id: string; date: string; status: string; notes?: string;
  student: { name: string; customer: { parentName: string }; school?: { name: string } };
  route: { name: string; driver?: { fullName: string } };
}

const STATUS_COLORS: Record<string, "success" | "warning" | "secondary" | "destructive"> = {
  PICKED_UP: "success", SCHEDULED: "warning", DROPPED_OFF: "secondary", ABSENT: "destructive",
};

export default function PickupsPage() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [routes, setRoutes] = useState<Array<{ id: string; name: string }>>([]);
  const [students, setStudents] = useState<Array<{ id: string; name: string; customer: { parentName: string } }>>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ studentId: "", routeId: "", date: new Date().toISOString().split("T")[0], status: "SCHEDULED", notes: "" });

  const load = () => fetch(`/api/pickups?date=${date}`).then(r => r.json()).then(setPickups);
  useEffect(() => { load(); }, [date]);
  useEffect(() => {
    fetch("/api/routes").then(r => r.json()).then(setRoutes);
    fetch("/api/customers").then(r => r.json()).then((customers) => {
      const all: typeof students = [];
      customers.forEach((c: { id: string; parentName: string; students: Array<{ id: string; name: string }> }) => c.students.forEach((s) => all.push({ id: s.id, name: s.name, customer: { parentName: c.parentName } })));
      setStudents(all);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/pickups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setOpen(false);
    load();
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/pickups", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    load();
  }

  const stats = { total: pickups.length, picked: pickups.filter(p => p.status === "PICKED_UP").length, dropped: pickups.filter(p => p.status === "DROPPED_OFF").length, absent: pickups.filter(p => p.status === "ABSENT").length };

  return (
    <div>
      <Header title="Pickups & Attendance" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-3">
            <Label>Date:</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-44" />
          </div>
          <Button onClick={() => { setForm({ studentId: "", routeId: "", date, status: "SCHEDULED", notes: "" }); setOpen(true); }}>
            <Plus className="w-4 h-4 mr-2" />Schedule Pickup
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[["Total", stats.total, ""], ["Picked Up", stats.picked, "text-blue-600"], ["Dropped Off", stats.dropped, "text-green-600"], ["Absent", stats.absent, "text-red-600"]].map(([label, val, color]) => (
            <Card key={label as string}><CardContent className="p-4 text-center"><p className="text-sm text-muted-foreground">{label}</p><p className={`text-2xl font-bold ${color}`}>{val}</p></CardContent></Card>
          ))}
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Parent</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Route / Driver</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pickups.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No pickups for {date}</TableCell></TableRow>}
                {pickups.map(p => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <CalendarCheck className="w-4 h-4 text-blue-500" />
                        <span className="font-medium">{p.student.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{p.student.customer.parentName}</TableCell>
                    <TableCell className="text-sm">{p.student.school?.name || "—"}</TableCell>
                    <TableCell>
                      <p className="text-sm">{p.route.name}</p>
                      <p className="text-xs text-muted-foreground">{p.route.driver?.fullName || "No driver"}</p>
                    </TableCell>
                    <TableCell><Badge variant={STATUS_COLORS[p.status] || "secondary"}>{p.status.replace("_", " ")}</Badge></TableCell>
                    <TableCell>
                      <Select value={p.status} onValueChange={v => updateStatus(p.id, v)}>
                        <SelectTrigger className="h-7 text-xs w-36"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                          <SelectItem value="PICKED_UP">Picked Up</SelectItem>
                          <SelectItem value="DROPPED_OFF">Dropped Off</SelectItem>
                          <SelectItem value="ABSENT">Absent</SelectItem>
                        </SelectContent>
                      </Select>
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
          <DialogHeader><DialogTitle>Schedule Pickup</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Student *</Label>
              <Select value={form.studentId} onValueChange={v => setForm(f => ({ ...f, studentId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                <SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.customer.parentName})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Route *</Label>
              <Select value={form.routeId} onValueChange={v => setForm(f => ({ ...f, routeId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select route" /></SelectTrigger>
                <SelectContent>{routes.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Schedule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
