import { useCallback, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Egg, Stroke } from '../../shared/genome';

type ScrawlPadProps = {
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
  maxStrokes: number;
  size?: number;
  egg?: Egg;
};

const EGG_PATH = 'M100 10 C150 10 190 100 190 160 C190 220 150 250 100 250 C50 250 10 220 10 160 C10 100 50 10 100 10 Z';

function quadraticMidpoints(pts: [number, number][]): string {
  if (pts.length === 0) return '';
  let d = `M${pts[0]![0] * 200} ${pts[0]![1] * 260}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1]!;
    const curr = pts[i]!;
    const cx = (prev[0] + curr[0]) / 2;
    const cy = (prev[1] + curr[1]) / 2;
    d += ` Q${prev[0] * 200} ${prev[1] * 260} ${cx * 200} ${cy * 260}`;
    d += ` T${curr[0] * 200} ${curr[1] * 260}`;
  }
  return d;
}

function pathLength(stroke: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i]![0] - stroke[i - 1]![0];
    const dy = stroke[i]![1] - stroke[i - 1]![1];
    total += Math.sqrt(dx * dx + dy * dy);
  }
  return total;
}

export function ScrawlPad({
  strokes,
  onChange,
  maxStrokes = 4,
  size = 140,
  egg,
}: ScrawlPadProps) {
  const clipId = `scrawl-clip-${useId().replace(/:/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const currentRef = useRef<Stroke>([]);
  const [current, setCurrent] = useState<Stroke>([]);
  const [isDrawing, setIsDrawing] = useState(false);

  const scrawlColor = egg
    ? `hsl(${egg.baseHue}, ${Math.min(100, egg.baseSat + 10)}%, ${egg.baseLight * (1 - 0.75 * (egg.speckleDark / 100))}%)`
    : 'var(--ink)';

  const addPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      let x = (clientX - rect.left) / rect.width;
      let y = (clientY - rect.top) / rect.height;
      x = Math.min(Math.max(x, 0), 1);
      y = Math.min(Math.max(y, 0), 1);
      const prev = currentRef.current;
      const last = prev[prev.length - 1];
      if (last) {
        const dx = x - last[0];
        const dy = y - last[1];
        if (Math.sqrt(dx * dx + dy * dy) < 0.02) return;
      }
      const next: Stroke = [...prev, [x, y]];
      currentRef.current = next;
      setCurrent(next);
    },
    []
  );

  const handleDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    if (strokes.length >= maxStrokes) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events in tests may not support pointer capture.
    }
    setIsDrawing(true);
    currentRef.current = [];
    setCurrent([]);
    addPoint(e.clientX, e.clientY);
  };

  const handleMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    addPoint(e.clientX, e.clientY);
  };

  const finish = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const stroke = currentRef.current;
    const len = pathLength(stroke);
    if (len < 0.03) {
      currentRef.current = [];
      setCurrent([]);
      return;
    }
    let downsampled: Stroke;
    if (stroke.length > 16) {
      downsampled = [];
      for (let i = 0; i < 16; i++) {
        const idx = Math.round((i / (16 - 1)) * (stroke.length - 1));
        downsampled.push(stroke[idx]!);
      }
    } else {
      downsampled = [...stroke];
    }
    onChange([...strokes, downsampled]);
    currentRef.current = [];
    setCurrent([]);
  }, [isDrawing, strokes, onChange]);

  const handleUp = () => {
    finish();
  };

  const handleCancel = () => {
    setIsDrawing(false);
    currentRef.current = [];
    setCurrent([]);
  };

  const undo = () => {
    onChange(strokes.slice(0, -1));
  };

  const clear = () => {
    onChange([]);
  };

  const height = (size / 200) * 260;

  return (
    <div
      className="relative"
      style={{ width: size, height, touchAction: 'none' }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 200 260"
        width={size}
        height={height}
        style={{
          touchAction: 'none',
          display: 'block',
          pointerEvents: 'auto',
        }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleCancel}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={EGG_PATH} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {strokes.map((stroke, si) => (
            <path
              key={si}
              fill="none"
              stroke={scrawlColor}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              d={quadraticMidpoints(stroke)}
            />
          ))}
          {current.length > 0 && (
            <path
              fill="none"
              stroke={scrawlColor}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              d={quadraticMidpoints(current)}
            />
          )}
        </g>
      </svg>
      <div className="flex gap-2 mt-2">
        <button
          onClick={undo}
          disabled={strokes.length === 0}
          className="text-xs text-ink-soft underline underline-offset-4 disabled:opacity-40 cursor-pointer"
        >
          Undo
        </button>
        <button
          onClick={clear}
          className="text-xs text-ink-soft underline underline-offset-4 cursor-pointer"
        >
          Clear
        </button>
        <span className="text-xs text-ink-soft">{strokes.length} of {maxStrokes} lines</span>
      </div>
    </div>
  );
}
