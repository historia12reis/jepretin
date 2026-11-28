import Link from "next/link";
import Booth from "@/components/Booth";
import SupportCard from "@/components/SupportCard";
import { BulbRow, Marquee } from "@/components/CarnivalHero";

export const metadata = {
  title: "Bilik Foto — Jepretin",
  description: "Masuk bilik foto Jepretin: jepret, kasih frame & filter, unduh atau cetak strip fotomu. Gratis tanpa login.",
};

export default function BoothPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#312e81_0%,#1e1b4b_45%,#0b0620_100%)]">
      <div className="no-print">
        <BulbRow />
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-display text-3xl font-extrabold">
            <span className="text-yellow-300">JEPRET</span>
            <span className="text-pink-400">IN</span>
            <span className="text-teal-300">!</span>
          </Link>
          <span className="text-sm font-semibold text-indigo-200">Bilik Foto 🎪</span>
        </div>
        <Marquee />
      </div>
      <div className="pt-10">
        <Booth />
      </div>
      <SupportCard />
    </main>
  );
}
