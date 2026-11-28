"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FILTERS,
  FRAMES,
  LAYOUTS,
  MODES,
  type FilterDef,
  type FrameTheme,
  type LayoutDef,
  type ModeDef,
} from "@/lib/frames";
import { composeStrip, renderFramePreview } from "@/lib/compose";

type Step = "setup" | "capturing" | "composing" | "result";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function todayLabel(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function fileStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

export default function Booth() {
  const [step, setStep] = useState<Step>("setup");
  const [mode, setMode] = useState<ModeDef>(MODES[0]);
  const [layout, setLayout] = useState<LayoutDef>(LAYOUTS[0]);
  const [filter, setFilter] = useState<FilterDef>(FILTERS[0]);
  const [frame, setFrame] = useState<FrameTheme>(FRAMES[0]);
  const [timerSec, setTimerSec] = useState(3);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [poseIndex, setPoseIndex] = useState(0);
  const [flash, setFlash] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [composeError, setComposeError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);

  const startCamera = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Maaf, browser ini tidak mendukung akses kamera. Coba pakai Chrome / Safari terbaru lewat koneksi HTTPS ya.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraError(null);
      setCameraReady(true);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(
          "Izin kamera ditolak. Jepretin tidak bisa menjepret tanpa kamera — izinkan akses kamera di pengaturan browser, lalu tekan tombol Coba Lagi ya.",
        );
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setCameraError(
          "Kamera tidak ditemukan di perangkat ini. Pastikan ada webcam / kamera depan yang terhubung, lalu coba lagi.",
        );
      } else {
        setCameraError(
          "Kamera belum bisa dibuka. Tutup aplikasi lain yang sedang memakai kamera, lalu coba lagi.",
        );
      }
      setCameraReady(false);
    }
  }, []);

  useEffect(() => {
    // Menyalakan kamera = sinkronisasi dengan sistem eksternal (perangkat);
    // setState terjadi di callback async setelah getUserMedia selesai.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startCamera();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [startCamera]);

  /** Ambil satu frame dari video, TIDAK mirrored, filter dibakar ke gambar. */
  const captureOne = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const targetW = 1280;
    const targetH = Math.round((targetW * mode.aspectH) / mode.aspectW);
    const c = document.createElement("canvas");
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    // Crop tengah dari sumber video agar sesuai rasio mode
    const srcRatio = video.videoWidth / video.videoHeight;
    const dstRatio = mode.aspectW / mode.aspectH;
    let sx = 0,
      sy = 0,
      sw = video.videoWidth,
      sh = video.videoHeight;
    if (srcRatio > dstRatio) {
      sw = Math.round(video.videoHeight * dstRatio);
      sx = Math.round((video.videoWidth - sw) / 2);
    } else {
      sh = Math.round(video.videoWidth / dstRatio);
      sy = Math.round((video.videoHeight - sh) / 2);
    }
    ctx.filter = filter.css === "none" ? "none" : filter.css;
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return c.toDataURL("image/png");
  }, [filter, mode]);

  const startSession = async () => {
    if (busyRef.current || !cameraReady) return;
    busyRef.current = true;
    setStep("capturing");
    setPhotos([]);
    setResultUrl(null);
    setComposeError(null);
    const taken: string[] = [];
    try {
      for (let i = 0; i < layout.poses; i++) {
        setPoseIndex(i);
        for (let t = timerSec; t >= 1; t--) {
          setCountdown(t);
          await sleep(1000);
        }
        setCountdown(null);
        setFlash(true);
        const shot = captureOne();
        await sleep(160);
        setFlash(false);
        if (shot) {
          taken.push(shot);
          setPhotos([...taken]);
        }
        if (i < layout.poses - 1) await sleep(700);
      }
      setStep("composing");
      const url = await composeStrip(taken, frame, layout, todayLabel());
      setResultUrl(url);
      setStep("result");
    } catch {
      setComposeError("Waduh, hasil foto gagal disusun. Coba Foto Lagi ya.");
      setStep("setup");
    } finally {
      busyRef.current = false;
      setCountdown(null);
    }
  };

  const downloadResult = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `jepretin-${fileStamp()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const resetAll = () => {
    setPhotos([]);
    setResultUrl(null);
    setPoseIndex(0);
    setStep("setup");
  };

  const inSession = step === "capturing" || step === "composing";

  return (
    <section id="booth" className="no-print mx-auto w-full max-w-6xl px-4 pb-24">
      <div className="rounded-[2rem] border-4 border-yellow-300/80 bg-indigo-950/80 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur sm:p-6">
        <h2 className="font-display text-center text-3xl font-bold text-yellow-200 sm:text-4xl">
          Bilik Foto Jepretin
        </h2>
        <p className="mt-1 text-center text-sm text-indigo-200">
          Atur mode, layout, filter &amp; frame — lalu jepret! Semua diproses di browser kamu, foto
          tidak diunggah ke mana pun.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* ===== Panggung kamera ===== */}
          <div className="w-full max-w-full min-w-0">
            <div
              className="relative mx-auto w-full max-w-[620px] overflow-hidden rounded-3xl border-4 bg-black lg:max-w-full"
              style={{ borderColor: frame.accent, aspectRatio: `${mode.aspectW} / ${mode.aspectH}` }}
            >
              <video
                ref={videoRef}
                playsInline
                muted
                className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
                style={{ filter: filter.css }}
              />
              {!cameraReady && !cameraError && (
                <div className="absolute inset-0 grid place-items-center bg-black/70 px-6 text-center text-sm text-white">
                  Menyalakan kamera… izinkan akses kamera saat browser bertanya ya.
                </div>
              )}
              {cameraError && (
                <div className="absolute inset-0 grid place-items-center bg-black/85 px-6 text-center">
                  <div>
                    <p className="text-sm leading-relaxed text-rose-200">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="mt-4 rounded-full bg-yellow-400 px-5 py-2 font-display text-sm font-bold text-indigo-950 transition-transform hover:scale-105"
                    >
                      Coba Lagi
                    </button>
                  </div>
                </div>
              )}
              {countdown !== null && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <span
                    key={countdown}
                    className="count-pop font-display text-[5.5rem] leading-none font-bold text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.45)] sm:text-[9rem]"
                  >
                    {countdown}
                  </span>
                </div>
              )}
              {flash && <div className="flash-anim pointer-events-none absolute inset-0 bg-white" />}
              {inSession && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-4 py-1 font-display text-sm font-bold text-yellow-200">
                  {step === "composing"
                    ? "Menyusun strip foto…"
                    : `Pose ${poseIndex + 1} dari ${layout.poses}`}
                </div>
              )}
              {/* strip mini progres pose */}
              {photos.length > 0 && step !== "result" && (
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                  {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={p}
                      alt={`Pose ${i + 1}`}
                      className="h-14 w-14 rounded-lg border-2 border-white object-cover shadow"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Tombol jepret */}
            {step !== "result" ? (
              <button
                type="button"
                disabled={!cameraReady || inSession}
                onClick={() => void startSession()}
                className="font-display mt-5 w-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 py-4 text-2xl font-bold text-white shadow-[0_10px_0_rgba(0,0,0,0.35)] transition-transform enabled:hover:scale-[1.02] enabled:active:translate-y-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {inSession ? "Bersiap…" : "📸 JEPRET!"}
              </button>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={downloadResult}
                  className="font-display rounded-full bg-yellow-400 py-3 text-lg font-bold text-indigo-950 transition-transform hover:scale-105"
                >
                  ⬇ Unduh
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="font-display rounded-full bg-teal-400 py-3 text-lg font-bold text-teal-950 transition-transform hover:scale-105"
                >
                  🖨 Cetak
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="font-display rounded-full bg-white/10 py-3 text-lg font-bold text-white ring-2 ring-white/40 transition-transform hover:scale-105"
                >
                  ↺ Foto Lagi
                </button>
              </div>
            )}
            {composeError && <p className="mt-3 text-center text-sm text-rose-300">{composeError}</p>}
            <p className="mt-3 text-center text-xs text-indigo-300">
              Hitung mundur:{" "}
              {[3, 5, 10].map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={inSession}
                  onClick={() => setTimerSec(s)}
                  className={`mx-1 rounded-full px-3 py-1 font-bold ${
                    timerSec === s ? "bg-yellow-400 text-indigo-950" : "bg-white/10 text-white"
                  } disabled:opacity-50`}
                >
                  {s} detik
                </button>
              ))}
            </p>
          </div>

          {/* ===== Panel hasil / pengaturan ===== */}
          <div className="w-full max-w-full min-w-0">
            {step === "result" && resultUrl ? (
              <div className="text-center">
                <p className="font-display text-xl font-bold text-yellow-200">
                  Jadi deh! Klik fotonya untuk langsung mengunduh 🎉
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl}
                  alt="Hasil strip foto Jepretin"
                  onClick={downloadResult}
                  className="mx-auto mt-4 h-auto max-h-[560px] w-auto max-w-full cursor-pointer rounded-xl shadow-2xl ring-4 ring-white/20 transition-transform hover:scale-[1.01]"
                  title="Klik untuk mengunduh"
                />
                <p className="mt-3 text-xs text-indigo-300">
                  Ukuran cetak 1200 × 1800 px (4 × 6 inci). Tombol Cetak memakai ukuran kertas 4R.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <OptionGroup label="1 · Mode — berapa orang?">
                  <div className="grid grid-cols-2 gap-2">
                    {MODES.map((m) => (
                      <Choice key={m.id} active={mode.id === m.id} onClick={() => setMode(m)} disabled={inSession}>
                        <span className="font-display font-bold">{m.name}</span>
                        <span className="block text-[11px] opacity-80">{m.desc}</span>
                      </Choice>
                    ))}
                  </div>
                </OptionGroup>

                <OptionGroup label="2 · Layout — susunan pose">
                  <div className="grid grid-cols-3 gap-2">
                    {LAYOUTS.map((l) => (
                      <Choice key={l.id} active={layout.id === l.id} onClick={() => setLayout(l)} disabled={inSession}>
                        <span className="font-display text-sm font-bold">{l.name}</span>
                        <span className="block text-[11px] opacity-80">{l.desc}</span>
                      </Choice>
                    ))}
                  </div>
                </OptionGroup>

                <OptionGroup label="3 · Filter — suasana foto">
                  <div className="-mx-1 flex w-full max-w-full gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
                    {FILTERS.map((f) => {
                      const active = filter.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={inSession}
                          onClick={() => setFilter(f)}
                          aria-pressed={active}
                          className={`relative w-[92px] shrink-0 overflow-hidden rounded-2xl bg-indigo-900/60 text-left transition disabled:opacity-50 ${
                            active
                              ? "scale-[1.04] ring-4 ring-pink-400"
                              : "ring-1 ring-white/25 hover:ring-2 hover:ring-white/60"
                          }`}
                        >
                          <span className="block h-[68px] overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/filter-sample.svg"
                              alt=""
                              aria-hidden
                              draggable={false}
                              className="h-full w-full object-cover"
                              style={{ filter: f.css }}
                            />
                          </span>
                          <span
                            className={`font-display block px-1 py-1.5 text-center text-[11px] leading-tight font-bold ${
                              active ? "bg-pink-500 text-white" : "text-indigo-100"
                            }`}
                          >
                            {f.name}
                          </span>
                          {active && (
                            <span className="absolute top-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-pink-500 text-[11px] font-bold text-white shadow">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </OptionGroup>

                <OptionGroup label="4 · Frame — pilih tema bingkai">
                  <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                    {FRAMES.map((f) => {
                      const active = frame.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={inSession}
                          onClick={() => setFrame(f)}
                          aria-pressed={active}
                          className={`min-w-0 overflow-hidden rounded-2xl bg-indigo-900/60 text-left transition disabled:opacity-50 ${
                            active
                              ? "scale-[1.03] ring-4 ring-yellow-300"
                              : "ring-1 ring-white/25 hover:ring-2 hover:ring-white/60"
                          }`}
                        >
                          <FramePreview frame={f} />
                          <span
                            className={`font-display block px-1 py-1.5 text-center text-[11px] leading-tight font-bold ${
                              active ? "bg-yellow-400 text-indigo-950" : "text-indigo-100"
                            }`}
                          >
                            {f.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </OptionGroup>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Area khusus cetak: hanya foto hasil */}
      {resultUrl && (
        <div id="print-area" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={resultUrl} alt="" />
        </div>
      )}
    </section>
  );
}

/**
 * Miniatur strip asli untuk galeri pilihan frame: digambar sekali saat mount
 * memakai jalur compositing yang sama dengan hasil akhir (compose.ts),
 * dengan foto dummy prosedural sebagai isi slot.
 */
function FramePreview({ frame }: { frame: FrameTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    void (async () => {
      try {
        await renderFramePreview(cv, frame);
      } catch {
        /* miniatur gagal digambar: kartu tetap tampil dengan nama frame */
      }
    })();
  }, [frame]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={360}
      aria-hidden
      className="block aspect-[2/3] h-auto w-full"
      style={{ background: `linear-gradient(160deg, ${frame.bg[0]}, ${frame.bg[1]})` }}
    />
  );
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="max-w-full min-w-0">
      <legend className="font-display mb-2 max-w-full text-sm font-bold tracking-wide text-yellow-200 uppercase">
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function Choice({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-w-0 rounded-2xl px-3 py-2.5 text-left break-words transition disabled:opacity-50 ${
        active
          ? "bg-yellow-400 text-indigo-950 shadow"
          : "bg-white/10 text-indigo-50 hover:bg-white/20"
      }`}
    >
      {children}
    </button>
  );
}
