import type { JudgeResponse } from '../../shared/types';

type TellHintProps = {
  tell: JudgeResponse['tell'];
};

export function TellHint({ tell }: TellHintProps) {
  if (!tell) return null;
  return (
    <p className="text-[15px] text-ink-soft">
      The giveaway: {tell.text}
    </p>
  );
}