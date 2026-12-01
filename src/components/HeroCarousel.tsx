"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, Sparkles } from "lucide-react";
import { HERO_SLIDES } from "@/data/games";

export default function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeIndex];

  const prevSlide = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const nextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
      <div
        className={`relative min-h-[290px] sm:min-h-[340px] w-full bg-gradient-to-r ${current.gradient} px-6 py-8 sm:px-10 sm:py-10 transition-all duration-500`}
      >
        {/* Ambient Decorative Glows */}
        <div
          className={`pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-gradient-to-br ${current.accentGlow} blur-3xl`}
        />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" />

        {/* Subtle Casino Grid Pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          {/* Left Content */}
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-amber-300 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              {current.badge}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                {current.title}
              </h1>
              <p className="bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-300 bg-clip-text text-xl font-black tracking-wide text-transparent sm:text-2xl lg:text-3xl">
                {current.highlight}
              </p>
            </div>

            <p className="max-w-xl text-xs leading-relaxed text-slate-200/90 sm:text-sm">
              {current.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/game/${current.gameSlug}`}
                className="glow-gold inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-7 py-3.5 text-sm font-black uppercase tracking-widest text-slate-950 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                {current.ctaLabel}
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                {current.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 backdrop-blur-md"
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {st.label}
                    </p>
                    <p className="text-xs font-black text-white">{st.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Showcase Game Cover */}
          <div className="flex shrink-0 items-center justify-center lg:pr-4">
            <Link
              href={`/game/${current.gameSlug}`}
              className="group relative block"
            >
              <div className="relative h-[220px] w-[165px] sm:h-[250px] sm:w-[188px] lg:h-[275px] lg:w-[206px] overflow-hidden rounded-2xl border-2 border-amber-400/45 bg-[#070b14] shadow-[0_14px_45px_rgba(0,0,0,0.65),0_0_32px_rgba(251,191,36,0.25)] transition-transform duration-300 group-hover:scale-[1.03]">
                <img
                  src={`/games/${current.gameSlug}.png`}
                  alt={current.title}
                  className="h-full w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              </div>
              <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-sky-400/45 bg-[#0a1224] px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-sky-300 shadow-lg">
                5×3 ВИДЕОСЛОТ
              </span>
            </Link>
          </div>
        </div>

        {/* Navigation Controls */}
        <div className="relative z-10 mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Слайд ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "w-8 bg-gradient-to-r from-amber-400 to-sky-400"
                    : "w-2 bg-white/25 hover:bg-white/50"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Предыдущий баннер"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-white transition hover:border-amber-400/50 hover:bg-black/60 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Следующий баннер"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-white transition hover:border-amber-400/50 hover:bg-black/60 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
