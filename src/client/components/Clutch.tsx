import { hashString } from '../../shared/rng';
import { EggSvg } from './EggSvg';
import type { Egg } from '../../shared/genome';

type ClutchProps = {
  eggs: Egg[];
  size?: number;
  wobble?: boolean;
};

export function Clutch({ eggs, size = 56, wobble = false }: ClutchProps) {
  return (
    <div className="flex gap-2 items-center">
      {eggs.map((egg, i) => {
        const tilt = hashString(`clutch-tilt:${i}`) % 12 - 6;
        return (
          <EggSvg
            key={i}
            egg={egg}
            size={size}
            tilt={tilt}
            label={`Egg ${i + 1} of ${eggs.length}`}
            className={wobble ? 'animate-wobble' : ''}
          />
        );
      })}
    </div>
  );
}