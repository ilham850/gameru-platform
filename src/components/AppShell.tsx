"use client";

import React from "react";
import { CasinoProvider } from "@/context/CasinoContext";
import Header from "@/components/Header";
import TopWinnersSidebar from "@/components/TopWinnersSidebar";
import Footer from "@/components/Footer";
import CasinoModals from "@/components/CasinoModals";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <CasinoProvider>
      <div className="flex min-h-screen flex-col bg-[#070b14] text-slate-100">
        <Header />
        <div className="flex flex-1 min-w-0">
          <TopWinnersSidebar />
          <div className="flex flex-1 flex-col min-w-0">
            <main className="flex-1 px-3 py-5 sm:px-6 lg:px-7">
              <div className="mx-auto max-w-[1520px]">{children}</div>
            </main>
            <Footer />
          </div>
        </div>
        <CasinoModals />
      </div>
    </CasinoProvider>
  );
}
