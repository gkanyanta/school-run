"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, AlertTriangle, DollarSign, Car, CreditCard } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Notification {
  id: string; type: string; title: string; message: string;
  isRead: boolean; createdAt: string;
}

const typeIcon: Record<string, React.ElementType> = {
  PAYMENT_REMINDER: DollarSign,
  INVOICE_DUE: CreditCard,
  SERVICE_REMINDER: Car,
  LICENSE_EXPIRY: AlertTriangle,
};

const typeColor: Record<string, string> = {
  PAYMENT_REMINDER: "text-green-500 bg-green-50",
  INVOICE_DUE: "text-blue-500 bg-blue-50",
  SERVICE_REMINDER: "text-orange-500 bg-orange-50",
  LICENSE_EXPIRY: "text-red-500 bg-red-50",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const load = () => fetch("/api/notifications").then(r => r.json()).then(setNotifications);
  useEffect(() => { load(); }, []);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    load();
  }

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <div>
      <Header title="Notifications" />
      <div className="p-3 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            <span className="font-medium">{unread} unread</span>
            {unread > 0 && <Badge variant="destructive">{unread}</Badge>}
          </div>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4 mr-2" />Mark All Read
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="p-0">
            {notifications.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No notifications</p>
              </div>
            )}
            {notifications.map(n => {
              const Icon = typeIcon[n.type] || Bell;
              const color = typeColor[n.type] || "text-slate-500 bg-slate-50";
              return (
                <div key={n.id} className={`flex items-start gap-4 p-4 border-b last:border-0 transition-colors ${!n.isRead ? "bg-blue-50/30" : ""}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`font-medium text-sm ${!n.isRead ? "text-slate-900" : "text-slate-600"}`}>{n.title}</p>
                      {!n.isRead && <div className="w-2 h-2 rounded-full bg-blue-500" />}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs shrink-0">{n.type.replace("_", " ")}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="text-center">
          <Button variant="outline" onClick={async () => {
            const notifs = [
              { type: "PAYMENT_REMINDER", title: "Payment Due", message: "5 customers have unpaid invoices this month" },
              { type: "LICENSE_EXPIRY", title: "License Expiring", message: "Driver license expires in 15 days" },
              { type: "SERVICE_REMINDER", title: "Vehicle Service Due", message: "Vehicle BAA 1234 service is due next week" },
            ];
            for (const n of notifs) {
              await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(n) });
            }
            load();
          }}>
            Generate Sample Notifications
          </Button>
        </div>
      </div>
    </div>
  );
}
