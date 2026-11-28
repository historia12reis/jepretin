"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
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

type Step =
  | "setup"
  | "capturing"
  | "waiting"
  | "review"
  | "retaking"
  | "composing"
  | "result";

/** Arah kamera: "user" = kamera depan, "environment" = kamera belakang. */
type FacingMode = "user" | "environment";

/** Cara jepret: "manual" = tekan tombol untuk tiap pose, "auto" = pose beruntun otomatis. */
type CaptureMode = "manual" | "auto";

const CAPTURE_MODES: { id: CaptureMode; name: string; desc: string }[] = [
  {
    id: "manual",
    name: "Manual",
    desc: "Tekan tombol untuk tiap pose — santai, atur gaya dulu",
  },
  {
    id: "auto",
    name: "Otomatis",
    desc: "Pose beruntun dengan jeda, seperti sekarang",
  },
];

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

/** Pesan ramah Bahasa Indonesia untuk kegagalan membuka kamera. */
function cameraErrorMessage(name: string): string {
  if (name === "UnsupportedError") {
    return "Maaf, browser ini tidak mendukung akses kamera. Coba pakai Chrome / Safari terbaru lewat koneksi HTTPS ya.";
  }
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Izin kamera ditolak. Jepretin tidak bisa menjepret tanpa kamera — izinkan akses kamera di pengaturan browser, lalu tekan tombol Coba Lagi ya.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "Kamera tidak ditemukan di perangkat ini. Pastikan ada webcam / kamera depan yang terhubung, lalu coba lagi.";
  }
  return "Kamera belum bisa dibuka. Tutup aplikasi lain yang sedang memakai kamera, lalu coba lagi.";
}

export default function Booth() {
  const [step, setStep] = useState<Step>("setup");
  const [mode, setMode] = useState<ModeDef>(MODES[0]);
  const [layout, setLayout] = useState<LayoutDef>(LAYOUTS[0]);
  const [filter, setFilter] = useState<FilterDef>(FILTERS[0]);
  const [frame, setFrame] = useState<FrameTheme>(FRAMES[0]);
  const [timerSec, setTimerSec] = useState(3);
  const [captureMode, setCaptureMode] = useState<CaptureMode>("manual");
  const pathname = usePathname();
  const isBoothRoute = pathname === "/booth";
  // Gerbang masuk (modal pemberitahuan): di rute /booth langsung tampil saat
  // mount; di beranda tampil lewat pemicu (CTA hero / bilik masuk viewport).
  const [showIntro, setShowIntro] = useState(isBoothRoute);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [facing, setFacing] = useState<FacingMode>("user");
  const [switching, setSwitching] = useState(false);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [poseIndex, setPoseIndex] = useState(0);
  const [flash, setFlash] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [composeError, setComposeError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  // true = gerbang masuk sudah pernah ditampilkan pada mount ini. Setelah
  // ditampilkan (dan apalagi setelah ditutup), pemicu lain tidak boleh
  // menampilkannya lagi — CTA cukup scroll, bilik cukup terlihat.
  const introSettledRef = useRef(isBoothRoute);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  /**
   * Buka stream kamera untuk arah `target`.
   * Mengembalikan { error: null, actual } bila sukses — `actual` adalah
   * facingMode yang dilaporkan track (lebih akurat daripada permintaan,
   * mis. di laptop berkamera tunggal) — atau { error: <nama error> } bila gagal.
   */
  const openCamera = useCallback(
    async (target: FacingMode): Promise<{ error: string | null; actual: FacingMode }> => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        return { error: "UnsupportedError", actual: target };
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            // ideal (bukan exact): di perangkat berkamera tunggal browser boleh
            // memakai kamera yang ada, jadi tidak error saat "balik kamera".
            facingMode: { ideal: target },
          },
          audio: false,
        });
        if (streamRef.current && streamRef.current !== stream) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        const reported = stream.getVideoTracks()[0]?.getSettings().facingMode;
        const actual: FacingMode =
          reported === "environment" || reported === "user" ? reported : target;
        return { error: null, actual };
      } catch (err) {
        return {
          error: err instanceof DOMException ? err.name : "UnknownError",
          actual: target,
        };
      }
    },
    [],
  );

  const startCamera = useCallback(
    async (target: FacingMode): Promise<boolean> => {
      const { error, actual } = await openCamera(target);
      if (error === null) {
        setFacing(actual);
        setCameraError(null);
        setCameraReady(true);
        return true;
      }
      setCameraError(cameraErrorMessage(error));
      setCameraReady(false);
      return false;
    },
    [openCamera],
  );

  useEffect(() => {
    // Menyalakan kamera = sinkronisasi dengan sistem eksternal (perangkat);
    // setState terjadi di callback async setelah getUserMedia selesai.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startCamera("user");
    return () => {
      stopStream();
    };
  }, [startCamera, stopStream]);

  /** Tutup gerbang masuk; setelah ini modal tidak tampil lagi pada mount ini. */
  const closeIntro = useCallback(() => {
    introSettledRef.current = true;
    setShowIntro(false);
  }, []);

  /**
   * Pemicu gerbang masuk KHUSUS di beranda (di rute /booth modal sudah tampil
   * dari state awal): (a) tombol CTA hero men-dispatch CustomEvent
   * "jepretin:enter-booth", atau (b) section bilik pertama kali masuk
   * viewport. Keduanya hanya bekerja sekali — dijaga introSettledRef.
   */
  useEffect(() => {
    if (isBoothRoute) return;
    const showOnce = () => {
      if (introSettledRef.current) return;
      introSettledRef.current = true;
      setShowIntro(true);
    };
    window.addEventListener("jepretin:enter-booth", showOnce);
    const el = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) showOnce();
        },
        { threshold: 0.12 },
      );
      observer.observe(el);
    }
    return () => {
      window.removeEventListener("jepretin:enter-booth", showOnce);
      observer?.disconnect();
    };
  }, [isBoothRoute]);

  /**
   * Ambil satu frame dari video, TIDAK mirrored, filter dibakar ke gambar.
   * Mirror hanya diterapkan pada preview lewat CSS (kamera depan), tidak di sini,
   * jadi hasil jepretan selalu apa adanya dari sensor.
   */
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

  /**
   * Jepret SATU pose pada indeks `index`: hitung mundur selama timerSec,
   * flash, lalu ambil gambarnya. Mengembalikan data URL jepretan
   * (atau null bila gambar belum siap diambil).
   */
  const shootPose = async (index: number): Promise<string | null> => {
    setPoseIndex(index);
    for (let t = timerSec; t >= 1; t--) {
      setCountdown(t);
      await sleep(1000);
    }
    setCountdown(null);
    setFlash(true);
    const shot = captureOne();
    await sleep(160);
    setFlash(false);
    return shot;
  };

  /**
   * Mode manual: jepret pose berikutnya dari daftar `current`, lalu berhenti
   * menunggu (step "waiting") — atau masuk review bila itu pose terakhir.
   * busyRef hanya terkunci selama hitung mundur + jepretan berlangsung,
   * BUKAN selama menunggu, jadi Balik Kamera tetap bisa dipakai saat menunggu.
   */
  const captureNextPose = async (current: string[]) => {
    if (busyRef.current || !cameraReady) return;
    busyRef.current = true;
    setStep("capturing");
    setComposeError(null);
    try {
      const shot = await shootPose(current.length);
      const taken = shot ? [...current, shot] : [...current];
      setPhotos(taken);
      setStep(taken.length >= layout.poses ? "review" : "waiting");
    } catch {
      setComposeError("Waduh, jepretan barusan gagal. Coba lagi ya.");
      setStep(current.length > 0 ? "waiting" : "setup");
    } finally {
      busyRef.current = false;
      setCountdown(null);
    }
  };

  /** Batalkan sesi manual di tengah jalan: buang pose yang sudah diambil. */
  const cancelSession = () => {
    if (busyRef.current) return;
    setPhotos([]);
    setResultUrl(null);
    setPoseIndex(0);
    setStep("setup");
  };

  const startSession = async () => {
    if (busyRef.current || !cameraReady) return;
    setPhotos([]);
    setResultUrl(null);
    setComposeError(null);
    setCameraNotice(null);
    if (captureMode === "manual") {
      // Mode manual: jepret pose pertama, lalu berhenti menunggu pengguna
      // menekan tombol lagi untuk pose berikutnya (di captureNextPose).
      await captureNextPose([]);
      return;
    }
    // Mode otomatis: semua pose beruntun dengan jeda singkat antar pose.
    busyRef.current = true;
    setStep("capturing");
    const taken: string[] = [];
    try {
      for (let i = 0; i < layout.poses; i++) {
        const shot = await shootPose(i);
        if (shot) {
          taken.push(shot);
          setPhotos([...taken]);
        }
        if (i < layout.poses - 1) await sleep(700);
      }
      // Semua pose terkumpul -> layar tinjau dulu, belum langsung disusun.
      setStep("review");
    } catch {
      setComposeError("Waduh, hasil foto gagal disusun. Coba Foto Lagi ya.");
      setStep("setup");
    } finally {
      busyRef.current = false;
      setCountdown(null);
    }
  };

  /** Susun strip dari pose-pose yang sudah ditinjau (tombol di layar review). */
  const composeNow = async () => {
    if (busyRef.current || photos.length === 0) return;
    busyRef.current = true;
    setStep("composing");
    setComposeError(null);
    try {
      const url = await composeStrip(photos, frame, layout, todayLabel());
      setResultUrl(url);
      setStep("result");
    } catch {
      setComposeError("Waduh, hasil foto gagal disusun. Coba Foto Lagi ya.");
      setStep("setup");
    } finally {
      busyRef.current = false;
    }
  };

  /**
   * Jepret ulang SATU pose dari layar review: hitung mundur yang sama,
   * satu jepretan, lalu foto pada indeks itu saja yang diganti dan
   * pengguna kembali ke layar review. Pose lain tidak disentuh.
   * Filter/mode/kamera yang sedang aktif ikut terpakai lewat captureOne.
   */
  const retakePose = async (index: number) => {
    if (busyRef.current || !cameraReady) return;
    busyRef.current = true;
    setStep("retaking");
    setPoseIndex(index);
    setComposeError(null);
    try {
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
        setPhotos((prev) => {
          const next = [...prev];
          next[index] = shot;
          return next;
        });
      }
    } catch {
      // Jepret ulang gagal: pose lama dipertahankan, kembali ke review.
    } finally {
      busyRef.current = false;
      setCountdown(null);
      setStep("review");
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

  const inSession = step === "capturing" || step === "composing" || step === "retaking";
  // Sesi dianggap berjalan juga saat menunggu jepretan manual berikutnya:
  // pengaturan tetap terkunci selama sesi, tapi tombol jepret & balik kamera
  // tetap aktif karena tidak ada proses yang sedang berjalan saat menunggu.
  const sessionActive = inSession || step === "waiting";
  const inReview = step === "review" || step === "retaking";

  /**
   * Balik kamera depan <-> belakang. Stream lama dihentikan dulu sebelum
   * meminta stream baru. Bila kamera tujuan gagal dibuka, otomatis kembali
   * ke kamera sebelumnya dan beri tahu pengguna — jangan sampai layar hitam.
   */
  const switchCamera = async () => {
    if (switching || inSession || !cameraReady || step === "result") return;
    const prev = facing;
    const next: FacingMode = prev === "user" ? "environment" : "user";
    setSwitching(true);
    setCameraNotice(null);
    stopStream();
    setCameraReady(false);
    const ok = await startCamera(next);
    if (!ok) {
      const back = await startCamera(prev);
      if (back) {
        setCameraNotice(
          next === "environment"
            ? "Kamera belakang tidak tersedia di perangkat ini, jadi tetap memakai kamera depan ya."
            : "Kamera depan tidak tersedia di perangkat ini, jadi tetap memakai kamera belakang ya.",
        );
      }
      // Bila kamera sebelumnya pun gagal dibuka, pesan error dari startCamera
      // tetap tampil di overlay panggung (perilaku error yang sudah ada).
    }
    setSwitching(false);
  };

  return (
    <section ref={sectionRef} id="booth" className="no-print mx-auto w-full max-w-6xl px-4 pb-24">
      <div className="relative rounded-[2rem] border-4 border-yellow-300/80 bg-indigo-950/80 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur sm:p-6">
        {showIntro && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pemberitahuan sebelum masuk bilik"
            className="no-print fixed inset-0 z-50 overflow-y-auto bg-indigo-950/80 backdrop-blur-sm"
          >
            <div className="flex min-h-full items-center justify-center py-6">
              <div className="mx-4 w-full max-w-sm min-w-0 rounded-3xl border-4 border-white/70 bg-gradient-to-b from-amber-300 to-yellow-400 p-6 text-center text-indigo-950 shadow-2xl sm:p-8">
                <p className="font-display text-3xl font-bold sm:text-4xl">
                  🎪 Sebelum Masuk Bilik…
                </p>
                <ul className="mx-auto mt-5 max-w-sm space-y-3 text-left font-display text-base font-bold sm:text-lg">
                  <li>1️⃣ Pilih strip &amp; frame favoritmu</li>
                  <li>2️⃣ Berpose sesukamu, jangan malu-malu!</li>
                  <li>3️⃣ Cetak foto terbaikmu, bawa pulang kenangannya</li>
                </ul>
                <button
                  type="button"
                  onClick={closeIntro}
                  className="font-display mt-6 w-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 py-3.5 text-xl font-bold text-white shadow-[0_8px_0_rgba(0,0,0,0.3)] transition-transform hover:scale-[1.02] active:translate-y-1"
                >
                  Siap, Jepret! 📸
                </button>
              </div>
            </div>
          </div>
        )}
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
                className={`absolute inset-0 h-full w-full object-cover ${
                  facing === "user" ? "-scale-x-100" : ""
                }`}
                style={{ filter: filter.css }}
              />
              {cameraReady && !cameraError && (
                <div className="absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                  {facing === "user" ? "🤳 Kamera depan" : "📷 Kamera belakang"}
                </div>
              )}
              {!cameraReady && !cameraError && (
                <div className="absolute inset-0 grid place-items-center bg-black/70 px-6 text-center text-sm text-white">
                  {switching
                    ? "Mengganti kamera…"
                    : "Menyalakan kamera… izinkan akses kamera saat browser bertanya ya."}
                </div>
              )}
              {cameraError && (
                <div className="absolute inset-0 grid place-items-center bg-black/85 px-6 text-center">
                  <div>
                    <p className="text-sm leading-relaxed text-rose-200">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => void startCamera(facing)}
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
                    : step === "retaking"
                      ? `Mengulang Pose ${poseIndex + 1}`
                      : `Pose ${poseIndex + 1} dari ${layout.poses}`}
                </div>
              )}
              {step === "waiting" && (
                <div className="absolute top-3 left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded-full bg-black/70 px-4 py-1 text-center font-display text-sm font-bold text-yellow-200">
                  Pose {photos.length} selesai — siap pose {photos.length + 1}?
                </div>
              )}
              {/* strip mini progres pose (disembunyikan di layar review: pose sudah tampil besar di panel tinjau) */}
              {photos.length > 0 && step !== "result" && step !== "review" && (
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

            {/* Tombol jepret + balik kamera */}
            {step !== "result" ? (
              <div className="mt-5 flex w-full max-w-full min-w-0 flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={inSession || (step !== "review" && !cameraReady)}
                  onClick={() =>
                    void (step === "review"
                      ? composeNow()
                      : step === "waiting"
                        ? captureNextPose(photos)
                        : startSession())
                  }
                  className="font-display min-w-0 flex-1 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 py-4 text-xl font-bold whitespace-nowrap text-white shadow-[0_10px_0_rgba(0,0,0,0.35)] transition-transform enabled:hover:scale-[1.02] enabled:active:translate-y-1 disabled:cursor-not-allowed disabled:opacity-50 sm:text-2xl"
                >
                  {step === "review"
                    ? "✨ Susun Strip Foto"
                    : step === "waiting"
                      ? `📸 Jepret Pose ${photos.length + 1} dari ${layout.poses}`
                      : inSession
                        ? "Bersiap…"
                        : "📸 JEPRET!"}
                </button>
                <button
                  type="button"
                  disabled={!cameraReady || inSession || switching}
                  onClick={() => void switchCamera()}
                  aria-label="Balik kamera depan atau belakang"
                  className="font-display shrink-0 rounded-full bg-white/10 px-4 py-3 text-sm font-bold whitespace-nowrap text-white ring-2 ring-white/40 transition-transform enabled:hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-4 sm:text-base"
                >
                  {switching ? "⏳ Beralih…" : "🔄 Balik Kamera"}
                </button>
              </div>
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
            {step === "waiting" && (
              <button
                type="button"
                onClick={cancelSession}
                className="font-display mx-auto mt-3 block rounded-full px-4 py-1.5 text-sm font-bold text-rose-300 underline-offset-4 transition-colors hover:text-rose-200 hover:underline"
              >
                ✕ Batalkan Sesi
              </button>
            )}
            {cameraNotice && step !== "result" && (
              <div className="mt-3 flex w-full max-w-full min-w-0 items-start gap-2 rounded-2xl bg-amber-400/15 px-4 py-2.5 text-left text-sm text-amber-200 ring-1 ring-amber-300/40">
                <p className="min-w-0 flex-1">{cameraNotice}</p>
                <button
                  type="button"
                  onClick={() => setCameraNotice(null)}
                  aria-label="Tutup pemberitahuan"
                  className="shrink-0 font-bold text-amber-200/80 transition-colors hover:text-amber-100"
                >
                  ✕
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
                  disabled={sessionActive}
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
            ) : inReview ? (
              <div className="w-full max-w-full min-w-0 space-y-4">
                <div>
                  <p className="font-display text-xl font-bold text-yellow-200">
                    Tinjau Pose Kamu 👀
                  </p>
                  <p className="mt-1 text-sm text-indigo-200">
                    {step === "retaking"
                      ? `Sedang mengulang Pose ${poseIndex + 1} — lihat ke kamera ya!`
                      : "Ada pose yang kurang sreg? Jepret ulang pose itu saja, pose lain tidak berubah."}
                  </p>
                </div>
                <div
                  className={`grid gap-3 ${photos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}
                >
                  {photos.map((p, i) => (
                    <figure
                      key={i}
                      className="min-w-0 overflow-hidden rounded-2xl bg-indigo-900/60 ring-1 ring-white/20"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p}
                        alt={`Pose ${i + 1}`}
                        className="block h-auto w-full"
                      />
                      <figcaption className="flex flex-col gap-1.5 px-2.5 py-2">
                        <span className="font-display text-sm font-bold text-indigo-50">
                          Pose {i + 1}
                        </span>
                        <button
                          type="button"
                          disabled={step !== "review" || !cameraReady}
                          onClick={() => void retakePose(i)}
                          className="font-display rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white ring-1 ring-white/40 transition enabled:hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          ↺ Ulangi Pose Ini
                        </button>
                      </figcaption>
                    </figure>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={step !== "review" || photos.length === 0}
                  onClick={() => void composeNow()}
                  className="font-display w-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 py-3.5 text-lg font-bold text-white shadow transition-transform enabled:hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ✨ Susun Strip Foto
                </button>
                <button
                  type="button"
                  disabled={step !== "review"}
                  onClick={resetAll}
                  className="font-display w-full rounded-full bg-white/10 py-3 text-base font-bold text-white ring-2 ring-white/40 transition-transform enabled:hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ↺ Ulang Semua Pose
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <OptionGroup label="1 · Mode — berapa orang?">
                  <div className="grid grid-cols-2 gap-2">
                    {MODES.map((m) => (
                      <Choice key={m.id} active={mode.id === m.id} onClick={() => setMode(m)} disabled={sessionActive}>
                        <span className="font-display font-bold">{m.name}</span>
                        <span className="block text-[11px] opacity-80">{m.desc}</span>
                      </Choice>
                    ))}
                  </div>
                </OptionGroup>

                <OptionGroup label="2 · Layout — susunan pose">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                    {LAYOUTS.map((l) => (
                      <Choice key={l.id} active={layout.id === l.id} onClick={() => setLayout(l)} disabled={sessionActive}>
                        <span className="font-display text-sm font-bold">{l.name}</span>
                        <span className="block text-[11px] opacity-80">{l.desc}</span>
                      </Choice>
                    ))}
                  </div>
                </OptionGroup>

                <OptionGroup label="3 · Cara Jepret — manual atau otomatis?">
                  <div className="grid grid-cols-2 gap-2">
                    {CAPTURE_MODES.map((c) => (
                      <Choice key={c.id} active={captureMode === c.id} onClick={() => setCaptureMode(c.id)} disabled={sessionActive}>
                        <span className="font-display font-bold">{c.name}</span>
                        <span className="block text-[11px] opacity-80">{c.desc}</span>
                      </Choice>
                    ))}
                  </div>
                </OptionGroup>

                <OptionGroup label="4 · Filter — suasana foto">
                  <div className="-mx-1 flex w-full max-w-full gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
                    {FILTERS.map((f) => {
                      const active = filter.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={sessionActive}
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

                <OptionGroup label="5 · Frame — pilih tema bingkai">
                  <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                    {FRAMES.map((f) => {
                      const active = frame.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={sessionActive}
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
