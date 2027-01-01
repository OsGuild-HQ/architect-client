/** A small picture made of dots, in the same spirit as the Doto headline. */
export function DotIcon({ rows, size, color = 'currentColor' }: { rows: readonly string[]; size: number; color?: string }) {
  return (
    <svg
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      aria-hidden="true"
      style={{ display: 'block', width: size, height: 'auto', fill: color }}
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => c === '#' && <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.38} data-x={x} data-y={y} />),
      )}
    </svg>
  )
}
