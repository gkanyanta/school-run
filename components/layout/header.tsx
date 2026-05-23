"use client";
import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function Header({ title }: { title: string }) {
  return (
    <header className="h-14 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-10">
      <h2 className="font-semibold text-slate-800">{title}</h2>
      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input placeholder="Search..." className="pl-9 w-48 h-8 text-xs" />
        </div>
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
