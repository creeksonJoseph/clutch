import { TRAIT_BY_ID, type TraitId } from './traits';

export function tellText(trait: TraitId, direction: 'higher' | 'lower'): string {
  const phrases: Record<TraitId, { higher: string; lower: string }> = {
    baseHue: { higher: 'a cooler base color', lower: 'a warmer base color' },
    baseSat: { higher: 'a more vivid color', lower: 'a duller color' },
    baseLight: { higher: 'a paler shell', lower: 'a darker shell' },
    speckleDensity: { higher: 'more speckles', lower: 'fewer speckles' },
    speckleSize: { higher: 'bigger speckles', lower: 'finer speckles' },
    speckleDark: { higher: 'darker speckles', lower: 'fainter speckles' },
    ringStrength: { higher: 'a heavier ring of blotches', lower: 'a fainter ring of blotches' },
    scrawlCount: { higher: 'more scrawl lines', lower: 'fewer scrawl lines' },
    scrawlLength: { higher: 'longer scrawls', lower: 'shorter scrawls' },
    scrawlWobble: { higher: 'wigglier scrawls', lower: 'straighter scrawls' },
  };
  return `The giveaway: ${phrases[trait][direction]} than the hosts usually have.`;
}

export function nullTellText(): string {
  return 'A near perfect copy. Nothing gave it away.';
}

function traitLabel(idOrLabel: string): string {
  return (TRAIT_BY_ID as Record<string, { label: string } | undefined>)[idOrLabel]?.label ?? idOrLabel;
}

export function evolutionNote(params: {
  tells: TraitId[];
  mutated: string | null;
  catchRate: number;
  hadEnoughData: boolean;
  direction?: string | undefined;
}): string {
  const pct = Math.round(params.catchRate * 100);
  let note: string;
  if (!params.hadEnoughData) {
    note = 'Too few eggs were inspected, so the hosts only drifted a little.';
  } else if (params.tells.length > 0) {
    const labels = params.tells.map(traitLabel);
    const list = labels.length === 1 ? labels[0] : `${labels[0]} and ${labels[1]}`;
    note = `Hosts tightened their ${list} after ${pct}% of forgeries were caught.`;
  } else {
    note = 'Forgers kept pace this time, so the hosts stayed loose and drifted.';
  }
  if (params.mutated) {
    const dir = params.direction ? ` ${params.direction}` : '';
    note += ` A mutation shifted ${traitLabel(params.mutated)}${dir}.`;
  }
  return note;
}

export type Tier = 'Hatchling' | 'Nestling' | 'Drongo' | 'Cuckoo Finch' | 'Master Mimic';

export function computeTier(days: number, detectionRate: number, foolRate: number): Tier {
  if (days < 3) return 'Hatchling';
  const rating = (detectionRate + foolRate) / 2;
  if (rating < 0.45) return 'Nestling';
  if (rating < 0.60) return 'Drongo';
  if (rating < 0.75) return 'Cuckoo Finch';
  return 'Master Mimic';
}

export function hueName(hue: number): string {
  if (hue < 15) return 'red';
  if (hue < 45) return 'orange';
  if (hue < 70) return 'yellow';
  if (hue < 160) return 'green';
  if (hue < 200) return 'teal';
  if (hue < 260) return 'blue';
  if (hue < 300) return 'purple';
  if (hue < 345) return 'pink';
  return 'red';
}