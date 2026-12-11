/** Grafik SVG sederhana yang dirender di server (tanpa library tambahan). */

export function LineChart({ data, unit = "donor" }: { data: { label: string; value: number }[]; unit?: string }) {
  const W = 480, H = 190, P = { l: 30, r: 12, t: 14, b: 28 };
  const max = Math.max(4, ...data.map((d) => d.value));
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const ticks = [0, Math.round(max / 2), max];

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Grafik ${unit} per bulan: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--color-brand-200)" strokeDasharray="3 4" />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">{t}</text>
          </g>
        ))}
        <polyline points={`${x(0)},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`} fill="#8f0f25" fillOpacity="0.08" stroke="none" />
        <polyline points={pts} fill="none" stroke="#8f0f25" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={d.label + i}>
            <circle cx={x(i)} cy={y(d.value)} r="4" fill="var(--color-surface)" stroke="#8f0f25" strokeWidth="2" />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{d.label}</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

const COLORS = ["#8f0f25", "#c4586c", "#f59e0b", "#fcd34d", "#0ea5e9", "#7dd3fc", "#6366f1", "#a5b4fc"];

export function Donut({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 42, C = 2 * Math.PI * R;
  let acc = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Komposisi golongan darah pendonor">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--color-brand-100)" strokeWidth="16" />
        {total > 0 &&
          data.map((d, i) => {
            const len = (d.value / total) * C;
            const el = (
              <circle key={d.label} cx="60" cy="60" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="16"
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} />
            );
            acc += len;
            return el;
          })}
      </svg>
      <ul className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} aria-hidden />
            <span className="font-semibold">{d.label}</span>
            <span className="ml-auto text-muted">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Grafik batang vertikal (SVG, dirender di server). */
export function BarChart({ data, unit = "donor", label }: { data: { label: string; value: number }[]; unit?: string; label: string }) {
  const W = 480, H = 200, P = { l: 30, r: 8, t: 16, b: 28 };
  const max = Math.max(4, ...data.map((d) => d.value));
  const slot = (W - P.l - P.r) / Math.max(1, data.length);
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const ticks = [0, Math.round(max / 2), max];

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value} ${unit}`).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--color-brand-200)" strokeDasharray="3 4" />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = P.l + slot * i + slot / 2;
          return (
            <g key={d.label + i}>
              <rect x={cx - bw / 2} y={y(d.value)} width={bw} height={Math.max(0, y(0) - y(d.value))} rx="3" fill="#8f0f25">
                <title>{`${d.label}: ${d.value} ${unit}`}</title>
              </rect>
              {d.value > 0 && <text x={cx} y={y(d.value) - 4} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--color-muted)">{d.value}</text>}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
