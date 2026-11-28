"use client";

const BULB_COLORS = ["#facc15", "#f472b6", "#38bdf8", "#4ade80", "#fb923c"];

export function BulbRow({ count = 24 }: { count?: number }) {
  return (
    <div className="flex items-start justify-between px-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="flex flex-col items-center">
          <span className="h-3 w-px bg-white/30" />
          <span
            className={`bulb ${i % 2 ? "bulb-alt" : ""} block h-3 w-3 rounded-full sm:h-3.5 sm:w-3.5`}
            style={{
              backgroundColor: BULB_COLORS[i % BULB_COLORS.length],
              boxShadow: `0 0 14px 3px ${BULB_COLORS[i % BULB_COLORS.length]}66`,
            }}
          />
        </span>
      ))}
    </div>
  );
}

export function Bunting({ className = "" }: { className?: string }) {
  const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#facc15"];
  const n = 18;
  return (
    <svg
      viewBox="0 0 900 60"
      className={`sway w-full ${className}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <path d="M0,6 Q450,58 900,6" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
      {Array.from({ length: n }).map((_, i) => {
        const x0 = (900 / n) * i;
        const x1 = (900 / n) * (i + 1);
        const t = (i + 0.5) / n;
        const ym = 6 + 52 * 2 * t * (1 - t) - 4;
        return (
          <polygon
            key={i}
            points={`${x0 + 2},${ym - 12} ${x1 - 2},${ym - 12} ${(x0 + x1) / 2},${ym + 22}`}
            fill={colors[i % colors.length]}
            opacity="0.95"
          />
        );
      })}
    </svg>
  );
}

export function Marquee() {
  const text = "TANPA LOGIN • GRATIS • LANGSUNG UNDUH • BISA CETAK • ";
  const row = text.repeat(4);
  return (
    <div className="no-print overflow-hidden border-y-4 border-yellow-300 bg-pink-600 py-2" aria-hidden>
      <div className="marquee-track flex w-max whitespace-nowrap">
        <span className="font-display pr-2 text-lg font-bold tracking-widest text-white">{row}</span>
        <span className="font-display pr-2 text-lg font-bold tracking-widest text-white">{row}</span>
      </div>
    </div>
  );
}

export default function CarnivalHero() {
  return (
    <header className="no-print relative overflow-hidden bg-[radial-gradient(ellipse_at_top,#312e81_0%,#1e1b4b_45%,#0b0620_100%)]">
      <BulbRow />
      <div className="mx-auto max-w-4xl px-4 pt-4 pb-10 text-center">
        <Bunting className="mx-auto mb-2 h-10 max-w-2xl" />
        <p className="font-display text-[11px] font-bold tracking-[0.22em] text-teal-300 uppercase sm:text-sm sm:tracking-[0.35em]">
          Selamat datang di pasar malam digital
        </p>
        <h1 className="font-display mt-2 text-[clamp(2.9rem,13.5vw,4.5rem)] leading-none font-extrabold tracking-tight sm:text-8xl">
          <span className="text-yellow-300 drop-shadow-[0_5px_0_rgba(190,24,93,0.9)]">JEPRET</span>
          <span className="text-pink-400 drop-shadow-[0_5px_0_rgba(30,27,75,0.9)]">IN</span>
          <span className="text-teal-300">!</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-indigo-100 sm:text-lg">
          Bilik foto online persis kayak di karnaval — pilih frame, pasang filter, hitung mundur,
          jepret! Hasilnya langsung bisa diunduh &amp; dicetak. Gratis, tanpa login, tanpa ribet.
        </p>
        <a
          href="#booth"
          onClick={() => {
            // Tetap scroll ke #booth (perilaku anchor bawaan), sekaligus beri
            // tahu Booth untuk menampilkan gerbang masuk. Booth yang menjaga
            // agar modal hanya tampil sekali per mount.
            window.dispatchEvent(new CustomEvent("jepretin:enter-booth"));
          }}
          className="font-display mt-7 inline-block max-w-full rounded-full bg-gradient-to-r from-yellow-300 to-orange-400 px-6 py-4 text-xl font-extrabold text-indigo-950 shadow-[0_10px_0_rgba(0,0,0,0.4)] transition-transform hover:scale-105 active:translate-y-1 sm:px-8 sm:text-2xl"
        >
          🎪 Masuk Bilik Foto — Gratis!
        </a>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-indigo-200">
          <span className="rounded-full bg-white/10 px-3 py-1">👥 Berdua / Rame-rame 4-6 orang</span>
          <span className="rounded-full bg-white/10 px-3 py-1">🖼️ 8 frame tematik</span>
          <span className="rounded-full bg-white/10 px-3 py-1">⏱️ Hitung mundur 3/5/10 detik</span>
          <span className="rounded-full bg-white/10 px-3 py-1">🔒 Foto tidak diunggah ke server</span>
        </div>
      </div>
      <Marquee />
    </header>
  );
}
