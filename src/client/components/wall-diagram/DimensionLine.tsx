const TICK_LENGTH = 1.5;

export function DimensionLine({ x1, y1, x2, y2, label }: { x1: number; y1: number; x2: number; y2: number; label: string }) {
  const isHorizontal = y1 === y2;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  return (
    <g className="dimension-line">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#616161" strokeWidth={0.1} />
      {isHorizontal ? (
        <>
          <line x1={x1} y1={y1 - TICK_LENGTH / 2} x2={x1} y2={y1 + TICK_LENGTH / 2} stroke="#616161" strokeWidth={0.1} />
          <line x1={x2} y1={y2 - TICK_LENGTH / 2} x2={x2} y2={y2 + TICK_LENGTH / 2} stroke="#616161" strokeWidth={0.1} />
        </>
      ) : (
        <>
          <line x1={x1 - TICK_LENGTH / 2} y1={y1} x2={x1 + TICK_LENGTH / 2} y2={y1} stroke="#616161" strokeWidth={0.1} />
          <line x1={x2 - TICK_LENGTH / 2} y1={y2} x2={x2 + TICK_LENGTH / 2} y2={y2} stroke="#616161" strokeWidth={0.1} />
        </>
      )}
      <text
        x={midX}
        y={midY}
        textAnchor="middle"
        dominantBaseline={isHorizontal ? "auto" : "middle"}
        fontSize={3}
        className="dimension-label"
        transform={isHorizontal ? undefined : `rotate(-90 ${midX} ${midY})`}
        dy={isHorizontal ? -0.8 : -0.8}
      >
        {label}
      </text>
    </g>
  );
}
