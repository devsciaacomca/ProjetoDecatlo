"use client";

import { useState } from "react";

import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <main className="print-dashboard-shell h-[100dvh] bg-slate-100 text-slate-900 overflow-hidden flex flex-col">
      <div className="print-dashboard-inner flex flex-1 h-full overflow-hidden">
        <div className="print-dashboard-chrome"><Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} /></div>

        <section className="print-dashboard-section flex min-w-0 flex-1 flex-col h-full overflow-hidden">
          <div className="print-dashboard-chrome"><Header onMenuClick={() => setSidebarOpen(true)} /></div>

          <main className="print-dashboard-content flex-1 overflow-y-auto">{children}</main>

          <div className="print-dashboard-chrome"><Footer /></div>
        </section>
      </div>
    </main>
  );
}
