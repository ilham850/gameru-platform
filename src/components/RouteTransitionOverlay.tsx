"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function RouteTransitionOverlay() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Skip initial mount so first page load isn't blocked
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }

    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    // Clear any in-flight timers from rapid clicks
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setVisible(true);
    setFading(false);
    setProgress(12);

    const t1 = setTimeout(() => setProgress(45), 90);
    const t2 = setTimeout(() => setProgress(82), 200);
    const t3 = setTimeout(() => setProgress(100), 310);
    const t4 = setTimeout(() => setFading(true), 370);
    const t5 = setTimeout(() => {
      setVisible(false);
      setFading(false);
      setProgress(0);
    }, 510);

    // Hard failsafe so overlay can never stay stuck
    const failsafe = setTimeout(() => {
      setVisible(false);
      setFading(false);
      setProgress(0);
    }, 700);

    timersRef.current = [t1, t2, t3, t4, t5, failsafe];

    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-[100] flex min-h-[100dvh] w-full flex-col items-center justify-center px-6 transition-opacity duration-150 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 38%, rgba(251,191,36,0.16) 0%, rgba(15,23,42,0.96) 52%, #050812 100%)",
      }}
    >
      <div className="flex w-full max-w-xs flex-col items-center text-center">
        <img
          src="/buttons/gameru_logo.png"
          alt="GAMERU"
          className="h-16 sm:h-20 w-auto object-contain drop-shadow-[0_0_28px_rgba(251,191,36,0.5)] select-none"
        />

        {/* Progress Bar */}
        <div className="mt-5 h-2 w-full overflow-hidden rounded-full border border-amber-400/25 bg-white/10 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 shadow-[0_0_14px_rgba(251,191,36,0.75)] transition-all duration-100 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Percentage Counter */}
        <div className="mt-2.5 flex items-center gap-2 text-xs font-black tracking-widest">
          <span className="uppercase text-slate-400">Загрузка</span>
          <span className="tabular-nums text-amber-300">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
