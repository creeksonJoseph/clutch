import type { JudgeResponse } from '../../shared/types';

type TellHintProps = {
  tell: JudgeResponse['tell'];
};

export function TellHint({ tell }: TellHintProps) {
  if (!tell) return null;
  const text = tell.text.startsWith('The giveaway:')
    ? tell.text
    : `The giveaway: ${tell.text}`;
  return (
    <p className="text-[15px] text-ink-soft text-center">
      {text}
    </p>
  );
}