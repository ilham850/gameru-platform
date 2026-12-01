"use client";

import React, { useState } from "react";
import { ShieldCheck, FileText, Headphones, X, Mail, MessageCircle } from "lucide-react";

type InfoModalType = "responsible" | "terms" | "contact" | null;

export default function Footer() {
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);

  return (
    <>
      <footer className="mt-14 border-t border-white/10 bg-[#060a14]">
        <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {/* Brand Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="gameru-logo-text text-2xl font-black tracking-[0.14em]">
                  GAMERU
                </span>
                <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                  18+
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                GAMERU — müasir onlayn slot və canlı kazino platforması. Sürətli
                AZN əməliyyatları, ədalətli RNG mexanikası və 24/7 VIP dəstək.
              </p>
            </div>

            {/* Responsible Gaming */}
            <div>
              <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Responsible Gaming
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("responsible")}
                    className="transition hover:text-amber-300 cursor-pointer"
                  >
                    Məsuliyyətli Oyun Prinsipləri
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("responsible")}
                    className="transition hover:text-amber-300 cursor-pointer"
                  >
                    Depozit və Vaxt Limitləri
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("responsible")}
                    className="transition hover:text-amber-300 cursor-pointer"
                  >
                    Özünü Məhdudlaşdırma (Self-Exclusion)
                  </button>
                </li>
              </ul>
            </div>

            {/* Terms & Conditions */}
            <div>
              <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
                <FileText className="h-4 w-4 text-sky-400" />
                Terms &amp; Conditions
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("terms")}
                    className="transition hover:text-sky-300 cursor-pointer"
                  >
                    İstifadəçi Razılaşması
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("terms")}
                    className="transition hover:text-sky-300 cursor-pointer"
                  >
                    Bonus və Mərc Qaydaları
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("terms")}
                    className="transition hover:text-sky-300 cursor-pointer"
                  >
                    Məxfilik Siyasəti &amp; KYC
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact Us */}
            <div>
              <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
                <Headphones className="h-4 w-4 text-amber-400" />
                Contact Us
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-sky-400" />
                  <span>support@gameru.az</span>
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span>24/7 Canlı Dəstək Xətti</span>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal("contact")}
                    className="mt-1 inline-flex items-center rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/20 cursor-pointer"
                  >
                    Bizimlə Əlaqə
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Payment Badges & Copyright */}
          <div className="mt-8 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-6 md:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {/* VISA Badge */}
              <div className="flex h-10 items-center justify-center rounded-xl border border-white/10 bg-[#0e162b] px-4 shadow-inner">
                <span className="text-base font-black italic tracking-wider text-[#38bdf8]">
                  VISA
                </span>
              </div>

              {/* Mastercard Badge */}
              <div className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#0e162b] px-4 shadow-inner">
                <div className="relative flex items-center">
                  <span className="h-5 w-5 rounded-full bg-[#eb001b] opacity-90" />
                  <span className="-ml-2 h-5 w-5 rounded-full bg-[#f79e1b] opacity-90" />
                </div>
                <span className="text-xs font-bold tracking-wide text-slate-200">
                  Mastercard
                </span>
              </div>

              {/* Crypto Badge */}
              <div className="flex h-10 items-center gap-2 rounded-xl border border-amber-400/20 bg-[#0e162b] px-4 shadow-inner">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/20 text-xs font-black text-amber-400">
                  ₿
                </span>
                <span className="text-xs font-bold tracking-wide text-amber-300">
                  Crypto <span className="text-slate-400 font-medium">(BTC / USDT / ETH)</span>
                </span>
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-500 md:text-right">
              © {new Date().getFullYear()} GAMERU Casino. Bütün hüquqlar qorunur. Yalnız 18+ istifadəçilər üçün.
            </p>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {infoModal && (
        <div
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0c1428] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h4 className="text-base font-black text-white">
                {infoModal === "responsible" && "Responsible Gaming — Məsuliyyətli Oyun"}
                {infoModal === "terms" && "Terms & Conditions — İstifadə Şərtləri"}
                {infoModal === "contact" && "Contact Us — 24/7 Dəstək"}
              </h4>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
              {infoModal === "responsible" && (
                <>
                  <p>
                    GAMERU platforması yalnız əyləncə məqsədlidir. İstifadəçilər 18
                    yaşından yuxarı olmalıdır.
                  </p>
                  <p>
                    Gündəlik və həftəlik depozit limitləri təyin edə, fasilə verə və
                    istənilən vaxt dəstək komandamızdan özünü məhdudlaşdırma tələb edə
                    bilərsiniz.
                  </p>
                </>
              )}
              {infoModal === "terms" && (
                <>
                  <p>
                    Bütün slot oyunları sertifikatlı təsadüfi ədədlər generatoru (RNG)
                    əsasında işləyir.
                  </p>
                  <p>
                    Hesab təhlükəsizliyi və ödənişlərin sürətli icrası üçün istifadəçi
                    məlumatları şifrələnmiş kanallarla qorunur.
                  </p>
                </>
              )}
              {infoModal === "contact" && (
                <>
                  <p>
                    Sualınız və ya texniki dəstək ehtiyacınız var? Komandamız 7/24
                    xidmətinizdədir:
                  </p>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1.5">
                    <p>
                      <strong className="text-amber-300">E-poçt:</strong> support@gameru.az
                    </p>
                    <p>
                      <strong className="text-sky-300">VIP Menecer:</strong> vip@gameru.az
                    </p>
                    <p>
                      <strong className="text-emerald-300">İş saatları:</strong> 24 saat / 7 gün
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2 text-xs font-black text-slate-950 hover:brightness-110 cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
