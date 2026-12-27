/**
 * Bandeau décoratif inspiré des motifs de pagne traditionnel.
 * SVG inline, discret, en tons or/terracotta.
 */
export default function MotifPagne({ className = "" }: { className?: string }) {
  const losanges = Array.from({ length: 24 }, (_, i) => i * 40);
  return (
    <svg
      aria-hidden="true"
      className={className}
      height="20"
      width="100%"
      preserveAspectRatio="none"
      viewBox="0 0 960 20"
    >
      {losanges.map((x) => (
        <g key={x}>
          <polygon
            points={`${x + 20},2 ${x + 34},10 ${x + 20},18 ${x + 6},10`}
            fill="none"
            stroke="var(--color-dore)"
            strokeWidth="1.5"
          />
          <polygon
            points={`${x + 20},6 ${x + 28},10 ${x + 20},14 ${x + 12},10`}
            fill="var(--color-terracotta)"
            opacity="0.7"
          />
        </g>
      ))}
    </svg>
  );
}
