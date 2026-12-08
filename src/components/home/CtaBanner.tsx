import Link from "next/link";
import { Icon } from "@/components/ui";
import { BloodDrop3D, PlusMark } from "@/components/illustrations";

export default function CtaBanner() {
  return (
    <section aria-labelledby="ajakan" className="container-page mt-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#a50021] via-[#7e0a1b] to-[#4a0b14] px-6 py-12 text-white shadow-[0_24px_50px_-20px_rgba(94,0,19,0.65)] sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/15" aria-hidden />
        <div className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 rounded-full border border-white/10" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-[#c4586c]/15 blur-3xl" aria-hidden />
        <BloodDrop3D className="pointer-events-none absolute -bottom-10 right-4 hidden h-[110%] w-auto opacity-[0.3] mix-blend-soft-light sm:block md:right-12 md:opacity-50" />
        <PlusMark className="pointer-events-none absolute right-10 top-8 h-6 w-6 text-white/25" />
        <PlusMark className="pointer-events-none absolute bottom-10 left-[45%] hidden h-5 w-5 text-white/20 md:block" />

        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ring-1 ring-white/25">
            <Icon name="heart" className="h-3.5 w-3.5" /> Gerakan Kemanusiaan
          </span>
          <h2 id="ajakan" className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Ayo Jadi Bagian dari Gerakan Kemanusiaan Ini!
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/85">
            Bergabunglah bersama BloodConnect. Satu kantong darah darimu bisa memberi kesempatan hidup bagi orang lain.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/jadi-pendonor" className="btn btn-white btn-lg">Daftar Sekarang <Icon name="arrow" className="h-5 w-5" /></Link>
            <Link href="/kegiatan" className="btn btn-lg border border-white/40 text-white hover:bg-white/10">Lihat Kegiatan</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
