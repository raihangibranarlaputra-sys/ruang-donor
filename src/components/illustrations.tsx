/** Ilustrasi vektor (SVG) Ruang Donor. Murni tampilan, tanpa data, aman dipakai di server maupun client. */

/** Tetesan darah bergaya 3D: gradasi volume, cahaya tepi, kilau, dan tanda tambah timbul. */
export function BloodDrop3D({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 340" className={className} aria-hidden>
      <defs>
        <radialGradient id="bd3-body" cx="0.32" cy="0.3" r="0.95">
          <stop offset="0" stopColor="#d9667a" />
          <stop offset="0.36" stopColor="#b0172f" />
          <stop offset="0.7" stopColor="#820f22" />
          <stop offset="1" stopColor="#3f0710" />
        </radialGradient>
        <radialGradient id="bd3-rim" cx="0.8" cy="0.9" r="0.55">
          <stop offset="0" stopColor="#e08a99" stopOpacity="0.75" />
          <stop offset="1" stopColor="#e08a99" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bd3-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bd3-plus" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f3cbd2" />
        </linearGradient>
        <filter id="bd3-plus-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#3f0710" floodOpacity="0.5" />
        </filter>
        <filter id="bd3-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="bd3-blur-s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <ellipse cx="150" cy="324" rx="82" ry="10" fill="#750a1d" opacity="0.32" filter="url(#bd3-blur)" />
      <path id="bd3-shape" d="M150 18C150 18 52 128 52 212a98 98 0 0 0 196 0C248 128 150 18 150 18Z" fill="url(#bd3-body)" />
      <path d="M150 18C150 18 52 128 52 212a98 98 0 0 0 196 0C248 128 150 18 150 18Z" fill="url(#bd3-rim)" />
      <path d="M78 212C78 178 96 146 122 112" stroke="url(#bd3-gloss)" strokeWidth="13" strokeLinecap="round" fill="none" opacity="0.55" />
      <ellipse cx="108" cy="104" rx="9" ry="19" transform="rotate(32 108 104)" fill="#fff" opacity="0.5" filter="url(#bd3-blur-s)" />
      <circle cx="92" cy="244" r="6" fill="#fff" opacity="0.28" filter="url(#bd3-blur-s)" />
      <g filter="url(#bd3-plus-shadow)" fill="url(#bd3-plus)">
        <rect x="133" y="172" width="34" height="86" rx="10" />
        <rect x="107" y="198" width="86" height="34" rx="10" />
      </g>
    </svg>
  );
}

/** Tetes kecil datar untuk dekorasi. */
export function MiniDrop({ className = "", tone = "red" }: { className?: string; tone?: "red" | "pink" }) {
  const [a, b] = tone === "red" ? ["#c4586c", "#8f0f25"] : ["#f6dde2", "#dc919f"];
  const id = `md-${tone}`;
  return (
    <svg viewBox="0 0 40 52" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <path d="M20 2C20 2 5 21 5 32a15 15 0 0 0 30 0C35 21 20 2 20 2Z" fill={`url(#${id})`} />
      <path d="M13 30c0-5 3-9 6-13" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function PlusMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M12 4v16M4 12h16" />
    </svg>
  );
}

/** Garis detak jantung (dekoratif). */
export function EcgLine({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 60" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" preserveAspectRatio="none">
      <path d="M0 32h120l14-22 18 44 16-34 10 12h222" />
    </svg>
  );
}

/** Komposisi visual hero: tetes darah 3D + elemen dekoratif bertema kesehatan. */
export function HeroArt() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[380px] lg:max-w-[460px]" aria-hidden>
      <div className="absolute inset-[6%] rounded-full bg-gradient-to-br from-brand-100 via-brand-50 to-surface" />
      <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.9),transparent_55%)]" />
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full text-brand-200">
        <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" />
        <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      </svg>

      <div className="anim-float absolute left-1/2 top-[8%] w-[48%] -translate-x-1/2 drop-shadow-[0_24px_30px_rgba(117,10,29,0.30)]">
        <div className="anim-beat"><BloodDrop3D className="h-auto w-full" /></div>
      </div>

      <MiniDrop className="anim-float-slow absolute left-[7%] top-[26%] h-12 w-9" />
      <MiniDrop tone="pink" className="anim-float-slow absolute right-[9%] top-[16%] h-9 w-7 [animation-delay:1.5s]" />
      <MiniDrop tone="pink" className="anim-float-slow absolute bottom-[22%] right-[6%] h-10 w-8 [animation-delay:3s]" />
      <PlusMark className="anim-float-slow absolute left-[16%] top-[12%] h-6 w-6 text-brand-300 [animation-delay:.8s]" />
      <PlusMark className="anim-float-slow absolute bottom-[30%] left-[9%] h-5 w-5 text-brand-300 [animation-delay:2.2s]" />
      <PlusMark className="anim-float-slow absolute right-[18%] top-[42%] h-4 w-4 text-brand-400 [animation-delay:3.4s]" />

      <div className="absolute -left-1 bottom-[10%] rounded-2xl border border-surface bg-surface/90 p-3 shadow-[var(--shadow-soft)] backdrop-blur sm:left-[-4%]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted">Golongan darah</div>
        <div className="mt-1.5 flex gap-1.5">
          {["A", "B", "AB", "O"].map((t) => (
            <span key={t} className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-50 px-1.5 text-xs font-extrabold text-brand-700">{t}</span>
          ))}
        </div>
      </div>
      <div className="absolute right-[-2%] top-[56%] flex items-center gap-2 rounded-2xl border border-surface bg-surface/90 px-3 py-2.5 shadow-[var(--shadow-soft)] backdrop-blur sm:right-[-5%]">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z" /></svg>
        </span>
        <span className="text-xs font-bold leading-tight text-ink">Setetes darah,<br />sejuta harapan</span>
      </div>
      <EcgLine className="absolute inset-x-[8%] bottom-[2%] h-10 w-[84%] text-brand-300/80" />
    </div>
  );
}
