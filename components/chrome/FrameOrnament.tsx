/**
 * The site's one ornament: a fine rectangular rule with small eight-point
 * star nodes at the corners. Purely geometric line work, aria-hidden.
 * The same star marks each reference in the reader's margin.
 */
export function StarNode({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">
      <path
        d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z M-5.66 -5.66 L5.66 5.66 M5.66 -5.66 L-5.66 5.66"
        fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function FrameOrnament() {
  return (
    <svg className="r-frame-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="r-frame-line" pathLength={1} d="M2 0.6 H98 M99.4 2 V98 M98 99.4 H2 M0.6 98 V2" />
      <g className="r-frame-star">
        {[[0.6, 0.6], [99.4, 0.6], [99.4, 99.4], [0.6, 99.4]].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x - 0.8} y={y - 0.8} width={1.6} height={1.6} transform={`rotate(45 ${x} ${y})`} />
        ))}
      </g>
    </svg>
  );
}
