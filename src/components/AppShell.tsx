"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { CasinoProvider } from "@/context/CasinoContext";
import Header from "@/components/Header";
import SidebarNav from "@/components/SidebarNav";
import Footer from "@/components/Footer";
import CasinoModals from "@/components/CasinoModals";
import RouteTransitionOverlay from "@/components/RouteTransitionOverlay";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isGamePage = pathname?.startsWith("/game/");

  return (
    <CasinoProvider>
      <RouteTransitionOverlay />
      {isGamePage ? (
        <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#050812] text-slate-100">
          <main className="flex flex-1 flex-col min-w-0">{children}</main>
          <CasinoModals />
        </div>
      ) : (
        <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#070b14] text-slate-100">
          <Header />
          <div className="flex flex-1 min-w-0">
            <SidebarNav />
            <div className="flex flex-1 flex-col min-w-0">
              <main className="flex-1 min-w-0 px-3 py-4 pb-10 sm:px-6 sm:py-5 lg:px-7">
                <div className="mx-auto w-full max-w-[1600px]">{children}</div>
              </main>
              <Footer />
            </div>
          </div>
          <CasinoModals />
        </div>
      )}
    </CasinoProvider>
  );
}
