import { EggSvg } from './EggSvg';
import type { Egg } from '../../shared/genome';

type ClutchProps = {
  eggs: Egg[];
  size?: number;
};

export function Clutch({ eggs, size = 56 }: ClutchProps) {
  return (
    <div className="flex gap-2 items-center">
      {eggs.map((egg, i) => (
        <EggSvg key={i} egg={egg} size={size} tilt={-6 + i * 4} label={`Egg ${i + 1} of ${eggs.length}`} />
      ))}
    </div>
  );
}