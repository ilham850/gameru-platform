"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, Sparkles } from "lucide-react";
import { HERO_SLIDES } from "@/data/games";

const AUTOPLAY_INTERVAL_MS = 4500;
const SWIPE_THRESHOLD_PX = 45;

export default function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const dragDeltaXRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  const totalSlides = HERO_SLIDES.length;

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  // Smooth auto-advance every 4.5s, paused while hovering, focused, or swiping
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPaused, totalSlides]);

  // Touch swipe handlers (mobile)
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    dragStartXRef.current = e.touches[0].clientX;
    dragDeltaXRef.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragStartXRef.current === null) return;
    dragDeltaXRef.current = e.touches[0].clientX - dragStartXRef.current;
  };

  const handleTouchEnd = () => {
    if (dragStartXRef.current !== null) {
      if (dragDeltaXRef.current <= -SWIPE_THRESHOLD_PX) {
        nextSlide();
      } else if (dragDeltaXRef.current >= SWIPE_THRESHOLD_PX) {
        prevSlide();
      }
    }
    dragStartXRef.current = null;
    dragDeltaXRef.current = 0;
    setIsPaused(false);
  };

  // Mouse drag handlers (desktop)
  const handleMouseDown = (e: React.MouseEvent) => {
    // Do not hijack clicks on links or buttons
    const target = e.target as HTMLElement;
    if (target.closest("a, button")) return;
    dragStartXRef.current = e.clientX;
    dragDeltaXRef.current = 0;
    isDraggingRef.current = true;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || dragStartXRef.current === null) return;
    dragDeltaXRef.current = e.clientX - dragStartXRef.current;
  };

  const handleMouseUp = () => {
    if (isDraggingRef.current && dragStartXRef.current !== null) {
      if (dragDeltaXRef.current <= -SWIPE_THRESHOLD_PX) {
        nextSlide();
      } else if (dragDeltaXRef.current >= SWIPE_THRESHOLD_PX) {
        prevSlide();
      }
    }
    isDraggingRef.current = false;
    dragStartXRef.current = null;
    dragDeltaXRef.current = 0;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Актуальные баннеры GAMERU"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        handleMouseUp();
        setIsPaused(false);
      }}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className="relative w-full overflow-hidden rounded-3xl border border-amber-400/20 bg-[#080f22] shadow-[0_20px_60px_rgba(0,0,0,0.55)] select-none"
    >
      {/* Sliding Track */}
      <div
        className="flex w-full transition-transform duration-500 ease-out will-change-transform"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {HERO_SLIDES.map((slide) => {
          const targetHref = slide.ctaHref ?? `/game/${slide.gameSlug}`;
          return (
            <div
              key={slide.id}
              className={`relative w-full shrink-0 bg-gradient-to-r ${slide.gradient} px-5 py-7 sm:px-9 sm:py-9 lg:px-11`}
            >
              {/* Ambient Decorative Glows */}
              <div
                className={`pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-gradient-to-br ${slide.accentGlow} blur-3xl`}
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

              <div className="relative z-10 flex flex-col justify-between gap-6 pb-8 lg:flex-row lg:items-center lg:pb-6">
                {/* Left Content */}
                <div className="max-w-2xl space-y-3.5 sm:space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-amber-300 backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>{slide.badge}</span>
                  </div>

                  <div className="space-y-1">
                    <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                      {slide.title}
                    </h1>
                    <p className="bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-300 bg-clip-text text-lg font-black tracking-wide text-transparent sm:text-2xl lg:text-3xl">
                      {slide.highlight}
                    </p>
                  </div>

                  <p className="max-w-xl text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                    {slide.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {slide.ctaLabel === "ИГРАТЬ" ? (
                      <Link
                        href={targetHref}
                        aria-label="ИГРАТЬ"
                        className="inline-flex items-center justify-center transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.97]"
                      >
                        <img
                          src="/buttons/play_btn.png"
                          alt="ИГРАТЬ"
                          draggable={false}
                          className="h-12 sm:h-14 w-auto object-contain drop-shadow-[0_4px_18px_rgba(251,191,36,0.45)] pointer-events-none select-none"
                        />
                      </Link>
                    ) : (
                      <Link
                        href={targetHref}
                        className="glow-gold inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-6 py-3 sm:px-7 sm:py-3.5 text-xs sm:text-sm font-black uppercase tracking-widest text-slate-950 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
                      >
                        <Play className="h-4 w-4 fill-slate-950" />
                        <span>{slide.ctaLabel}</span>
                      </Link>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {slide.stats.map((st) => (
                        <div
                          key={st.label}
                          className="rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 sm:py-2 backdrop-blur-md"
                        >
                          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                            {st.label}
                          </p>
                          <p className="text-[11px] sm:text-xs font-black text-white">
                            {st.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Showcase Game Cover */}
                <div className="flex shrink-0 items-center justify-center lg:pr-4">
                  <Link href={targetHref} className="group relative block">
                    <div className="relative h-[195px] w-[146px] sm:h-[235px] sm:w-[176px] lg:h-[260px] lg:w-[195px] overflow-hidden rounded-2xl border-2 border-amber-400/45 bg-[#070b14] shadow-[0_14px_45px_rgba(0,0,0,0.65),0_0_32px_rgba(251,191,36,0.25)] transition-transform duration-300 group-hover:scale-[1.03]">
                      <img
                        src={`/games/${slide.gameSlug}.png`}
                        alt={slide.title}
                        decoding="async"
                        draggable={false}
                        className="h-full w-full object-cover object-center"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    </div>
                    <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-sky-400/45 bg-[#0a1224] px-3 py-1 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-sky-300 shadow-lg">
                      {slide.coverLabel ?? "ВИДЕОСЛОТ"}
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Controls Bar: Dots + Prev/Next Arrows (cleanly positioned, never overlapping CTAs) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex items-center justify-between px-5 sm:px-9 lg:px-11">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-2.5 py-1.5 backdrop-blur-md">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Перейти к слайду ${idx + 1}: ${slide.title}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              onClick={() => setActiveIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === activeIndex
                  ? "w-7 bg-gradient-to-r from-amber-400 to-sky-400"
                  : "w-2 bg-white/30 hover:bg-white/60"
              }`}
            />
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Предыдущий слайд"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/15 bg-black/50 text-white backdrop-blur-md transition hover:border-amber-400/60 hover:bg-black/75 hover:text-amber-300 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Следующий слайд"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/15 bg-black/50 text-white backdrop-blur-md transition hover:border-amber-400/60 hover:bg-black/75 hover:text-amber-300 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
