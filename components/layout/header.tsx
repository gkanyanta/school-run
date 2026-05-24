"use client";
import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useMobileMenu } from "./mobile-menu-context";

export function Header({ title }: { title: string }) {
  const { toggle } = useMobileMenu();

  return (
    <header className="h-14 border-b bg-white flex items-center justify-between px-4 sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          className="md:hidden p-1 rounded text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
        <h2 className="font-semibold text-slate-800 text-sm sm:text-base">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        <Link href="/notifications">
          <Button variant="ghost" size="icon" className="relative">
            <Bell size={18} />
          </Button>
        </Link>
        <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center text-white text-sm font-bold">
          A
        </div>
      </div>
    </header>
  );
}
