type ScrawlPadProps = {
  strokes: [number, number][][];
  onChange: (strokes: [number, number][][]) => void;
  maxStrokes: number;
};

export function ScrawlPad({ strokes, onChange, maxStrokes }: ScrawlPadProps) {
  return (
    <div className="relative">
      <p className="text-xs text-ink-soft">Draw scrawl lines on the egg</p>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(strokes.slice(0, -1))}
          disabled={strokes.length === 0}
          className="text-xs border border-ink px-2 py-1 rounded"
        >
          Undo
        </button>
        <button
          onClick={() => onChange([])}
          className="text-xs border border-ink px-2 py-1 rounded"
        >
          Clear
        </button>
        <span className="text-xs text-ink-soft">{strokes.length} of {maxStrokes} lines</span>
      </div>
    </div>
  );
}