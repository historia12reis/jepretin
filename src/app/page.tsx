import Booth from "@/components/Booth";
import CarnivalHero from "@/components/CarnivalHero";
import SupportCard from "@/components/SupportCard";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0b0620]">
      <CarnivalHero />
      <div className="bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#0b0620_70%)] pt-10">
        <Booth />
      </div>
      <SupportCard />
      <footer className="no-print border-t border-white/10 py-6 text-center text-xs text-indigo-300">
        Jepretin — photo booth online gratis tanpa login. Semua foto diproses 100% di browser kamu
        dan tidak pernah diunggah ke server.
      </footer>
    </main>
  );
}
