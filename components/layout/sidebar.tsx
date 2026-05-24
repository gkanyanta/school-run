"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FileText, CreditCard, DollarSign,
  Car, MapPin, School, Bell, BarChart3, Shield, Bus,
  CalendarCheck, LogOut, ChevronLeft, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useMobileMenu } from "./mobile-menu-context";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Expenses", href: "/expenses", icon: DollarSign },
  { label: "Drivers", href: "/drivers", icon: Car },
  { label: "Vehicles", href: "/vehicles", icon: Bus },
  { label: "Routes", href: "/routes", icon: MapPin },
  { label: "Schools", href: "/schools", icon: School },
  { label: "Pickups", href: "/pickups", icon: CalendarCheck },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Users", href: "/users", icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { isOpen, close } = useMobileMenu();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={close}
        />
      )}

      <aside className={cn(
        "flex flex-col bg-slate-900 text-white transition-all duration-300",
        // Mobile: fixed drawer, slides in/out
        "fixed inset-y-0 left-0 z-30 w-72",
        isOpen ? "translate-x-0" : "-translate-x-full",
        // Desktop: static sidebar, always visible
        "md:static md:inset-auto md:z-auto md:translate-x-0 md:min-h-screen",
        collapsed ? "md:w-16" : "md:w-64",
      )}>
        <div className="flex items-center justify-between px-4 py-5 border-b border-slate-700">
          {!collapsed && (
            <div>
              <h1 className="font-bold text-lg text-yellow-400">School Run</h1>
              <p className="text-xs text-slate-400">Pickup Management</p>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white hidden md:block"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                title={label}
                onClick={close}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-slate-700",
                  active ? "bg-yellow-500/20 text-yellow-400 border-r-2 border-yellow-400" : "text-slate-300"
                )}
              >
                <Icon size={18} className="shrink-0" />
                <span className={cn("md:hidden", !collapsed && "md:inline")}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-700 p-4 space-y-3">
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="flex items-center gap-3 text-sm text-slate-400 hover:text-white w-full"
            >
              <LogOut size={18} />
              <span className={cn("md:hidden", !collapsed && "md:inline")}>Logout</span>
            </button>
          </form>
          <p className={cn("text-xs text-slate-500 leading-snug", collapsed && "md:hidden")}>
            Developed by{" "}
            <a
              href="https://www.privtech.net"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-yellow-400 underline underline-offset-2 transition-colors"
            >
              Privtech Solutions Ltd.
            </a>
          </p>
        </div>
      </aside>
    </>
  );
}
