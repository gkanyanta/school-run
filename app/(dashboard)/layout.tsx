import { Sidebar } from "@/components/layout/sidebar";
import { MobileMenuProvider } from "@/components/layout/mobile-menu-context";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <MobileMenuProvider>
      <div className="flex h-full min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-slate-50 min-w-0">{children}</main>
      </div>
    </MobileMenuProvider>
  );
}
