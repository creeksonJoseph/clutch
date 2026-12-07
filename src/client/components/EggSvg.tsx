import { mulberry32 } from '../../shared/rng';
import type { Egg } from '../../shared/genome';
import React, { useId } from 'react';

type EggSvgProps = {
  egg: Egg;
  size: number;
  state?: 'idle' | 'picked' | 'fake' | 'ejected';
  label?: string;
  tilt?: number;
  crackProgress?: number;
  showChick?: boolean;
  shaking?: boolean;
  className?: string;
};

const EGG_PATH = 'M100 10 C150 10 190 100 190 160 C190 220 150 250 100 250 C50 250 10 220 10 160 C10 100 50 10 100 10 Z';
const CRACK_PATH = 'M40 100 L70 130 L90 105 L115 150 L140 125 L160 165';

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

export function EggSvg({
  egg,
  size,
  state = 'idle',
  label,
  tilt = 0,
  crackProgress,
  showChick,
  shaking,
  className,
}: EggSvgProps) {
  const uid = useId().replace(/:/g, '');
  const ringCount = Math.round(egg.ringStrength / 6);
  const ringRng = mulberry32(egg.speckleSeed ^ 0x9e3779b9);
  const speckleRng = mulberry32(egg.speckleSeed);
  const speckleColor = `hsl(${egg.baseHue}, ${Math.min(100, egg.baseSat + 10)}%, ${egg.baseLight * (1 - 0.75 * (egg.speckleDark / 100))}%)`;
  const ringColor = `hsl(${egg.baseHue}, ${egg.baseSat}%, ${egg.baseLight * 0.55}%)`;
  const scrawlColor = speckleColor;

  const ringBlotches: React.ReactNode[] = [];
  const count = Math.max(1, ringCount);
  for (let i = 0; i < ringCount; i++) {
    const rx = 6 + egg.ringStrength * 0.12;
    const ry = rx * 0.7;
    const x = 25 + (i + ringRng() * 0.8) * (150 / count);
    const y = 175 + (ringRng() - 0.5) * 24;
    ringBlotches.push(
      <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={ringColor} opacity={0.55} />
    );
  }

  const speckles: React.ReactNode[] = [];
  for (let i = 0; i < egg.speckleDensity; i++) {
    let x = 0;
    let y = 0;
    let tries = 0;
    while (tries < 20) {
      x = 12 + speckleRng() * 176;
      y = 22 + speckleRng() * 216;
      if (((x - 100) / 88) ** 2 + ((y - 140) / 108) ** 2 < 1) break;
      tries++;
    }
    if (tries >= 20) continue;
    const r = egg.speckleSize * 0.7 * (0.6 + speckleRng() * 0.8);
    const opacity = 0.6 + speckleRng() * 0.4;
    speckles.push(
      <circle key={i} cx={x} cy={y} r={r} fill={speckleColor} opacity={opacity} />
    );
  }

  const scrawls = (egg.scrawls ?? []).map((stroke: [number, number][], si: number) => (
    <path key={si} fill="none" stroke={scrawlColor} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" d={quadraticMidpoints(stroke)} />
  ));

  const scale = state === 'picked' ? 1.06 : state === 'ejected' ? 0.9 : 1;
  const outlineWidth = state === 'picked' || state === 'fake' ? 3 : 2;
  const outlineOpacity = state === 'picked' || state === 'fake' ? 1 : 0.35;
  const outlineColor = state === 'picked' || state === 'fake' ? 'var(--rust)' : 'var(--ink)';

  const crackLength = CRACK_PATH.length;
  const dashOffset = crackProgress !== undefined ? crackLength * (1 - Math.min(Math.max(crackProgress, 0), 1)) : 0;

  const transform = `scale(${scale}) rotate(${tilt}deg)`;

  return (
    <svg
      viewBox="0 0 200 260"
      width={size}
      height={(size / 200) * 260}
      role="img"
      aria-label={label ?? `Egg`}
      className={
        state === 'ejected' ? 'animate-eject' : shaking ? 'animate-shake' : className ?? undefined
      }
      style={{
        transform,
        transformOrigin: '50% 50%',
        display: 'block',
      }}
    >
      <defs>
        <clipPath id={`egg-clip-${uid}`}>
          <path d={EGG_PATH} />
        </clipPath>
        <radialGradient id={`shade-light-${uid}`} cx="35%" cy="25%" r="60%">
          <stop offset="0" stopColor="white" stopOpacity={0.35} />
          <stop offset="1" stopColor="white" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`shade-dark-${uid}`} cx="85%" cy="85%" r="40%">
          <stop offset="0" stopColor="black" stopOpacity={0.18} />
          <stop offset="1" stopColor="black" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g clipPath={`url(#egg-clip-${uid})`}>
        <path d={EGG_PATH} fill={`hsl(${egg.baseHue}, ${egg.baseSat}%, ${egg.baseLight}%)`} />
        {ringBlotches}
        {speckles}
        {scrawls}
        {state === 'fake' && crackProgress !== undefined && (
          <path
            d={CRACK_PATH}
            fill="none"
            stroke="var(--rust)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={crackLength}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 300ms ease' }}
          />
        )}
        <rect width="200" height="260" fill={`url(#shade-light-${uid})`} />
        <rect width="200" height="260" fill={`url(#shade-dark-${uid})`} />
      </g>
      <path d={EGG_PATH} fill="none" stroke={outlineColor} strokeWidth={outlineWidth} strokeOpacity={outlineOpacity} />
      {showChick && state === 'fake' && (
        <g clipPath={`url(#egg-clip-${uid})`} transform="translate(85, 150) scale(0.85)">
          <circle cx="22" cy="26" r="18" fill="var(--straw)" />
          <circle cx="16" cy="20" r="3" fill="var(--ink)" />
          <path d="M26 30 L34 30 L30 36 Z" fill="var(--rust)" />
        </g>
      )}
    </svg>
  );
}
