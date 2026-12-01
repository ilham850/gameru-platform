import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <span className="gameru-logo-text text-6xl font-black">404</span>
      <h1 className="mt-3 text-xl font-black text-white">Oyun tapılmadı</h1>
      <p className="mt-1 text-xs text-slate-400">
        Axtardığınız oyun mövcud deyil və ya başqa ünvana köçürülüb.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-xl bg-gradient-to-r from-amber-400 to-sky-400 px-6 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950"
      >
        Ana Səhifəyə Qayıt
      </Link>
    </div>
  );
}
