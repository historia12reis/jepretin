/**
 * Kartu dukungan Saweria — tampil setelah section bilik di beranda & /booth.
 * Jepretin tetap gratis tanpa login; kartu ini murni ajakan sukarela.
 */
export default function SupportCard() {
  return (
    <section className="no-print mx-auto w-full max-w-6xl px-4 pb-20">
      <div className="rounded-[2rem] bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.45)] ring-4 ring-yellow-200/60 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-amber-950 sm:text-3xl">
          💛 Dukung Jepretin
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm font-semibold text-amber-900 sm:text-base">
          Jepretin selalu gratis tanpa login, ramai seperti pasar malam — dukunganmu membantu
          pengembangan Jepretin dan menghadirkan frame-frame baru yang makin meriah! 🎪
        </p>
        <a
          href="https://saweria.co/berbagiKebaikan12"
          target="_blank"
          rel="noopener noreferrer"
          className="font-display mt-5 inline-block rounded-full bg-indigo-950 px-7 py-3 text-lg font-bold text-yellow-300 shadow-lg transition-transform hover:scale-105"
        >
          ☕ Donasi via Saweria
        </a>
      </div>
    </section>
  );
}
