// Registrations per day, as plain SVG bars (no chart library needed for one series).
export function DailyChart({ days }: { days: { day: string; n: number }[] }) {
  if (days.length === 0) return null;
  const max = Math.max(1, ...days.map((d) => d.n));
  const W = 640, H = 140, gap = 3;
  const bw = Math.max(2, (W - gap * (days.length - 1)) / days.length);
  const total = days.reduce((s, d) => s + d.n, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={`${total} registrations over ${days.length} days`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#151412" strokeWidth="1" />
        {days.map((d, i) => {
          const h = (d.n / max) * (H - 14);
          const x = i * (bw + gap);
          return (
            <g key={d.day}>
              <title>{`${d.day}: ${d.n}`}</title>
              <rect x={x} y={H - h} width={bw} height={h} fill={d.n === max ? "#D23A1F" : "#151412"} />
              {d.n === max && d.n > 0 ? <text x={x + bw / 2} y={H - h - 4} textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)">{d.n}</text> : null}
            </g>
          );
        })}
        <text x="0" y={H + 14} fontSize="10" fontFamily="var(--font-mono)" fill="#6E6A62">{days[0].day}</text>
        <text x={W} y={H + 14} fontSize="10" fontFamily="var(--font-mono)" fill="#6E6A62" textAnchor="end">{days[days.length - 1].day}</text>
      </svg>
    </figure>
  );
}
