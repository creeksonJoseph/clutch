import type { CSSProperties } from 'react';

type CuckooMascotProps = {
  mood?: 'worried' | 'happy' | 'thinking';
};

export function CuckooMascot({ mood = 'worried' }: CuckooMascotProps) {
  const eyes = mood === 'happy'
    ? <path d="M18 27 Q22 23 26 27 M38 27 Q42 23 46 27" fill="none" stroke="#1e1b16" strokeWidth="2.5" strokeLinecap="round" />
    : <g fill="#1e1b16"><ellipse cx="22" cy="27" rx="2.2" ry="3" /><ellipse cx="42" cy="27" rx="2.2" ry="3" /></g>;
  const mouth = mood === 'happy'
    ? <path d="M28 37 Q32 42 36 37" fill="none" stroke="#8b4b2d" strokeWidth="2" strokeLinecap="round" />
    : <path d="M28 39 Q32 35 36 39" fill="none" stroke="#8b4b2d" strokeWidth="2" strokeLinecap="round" />;

  return (
    <div className="cuckoo-guide" style={{ '--cuckoo-delay': '0s' } as CSSProperties}>
      <div className={`cuckoo-bird cuckoo-${mood}`} aria-hidden="true">
        <svg viewBox="0 0 64 64" width="54" height="54">
          <path d="M12 49 Q7 55 4 57 Q17 58 25 52" fill="#8a6540" />
          <path d="M18 46 Q12 39 14 28 Q16 13 31 10 Q46 8 51 22 Q56 37 45 48 Q31 58 18 46Z" fill="#7d8b78" stroke="#354536" strokeWidth="2" />
          <path d="M20 39 Q31 30 45 39 Q39 51 27 49Z" fill="#e9d6ae" />
          <path d="M18 19 Q25 5 40 11 Q47 13 50 22 Q39 17 31 20Z" fill="#5c6b5b" />
          <path d="M48 29 L61 33 L49 37Z" fill="#c58a3d" stroke="#8b5a25" strokeWidth="1.5" />
          {eyes}
          {mouth}
          <path d="M23 51 L21 59 M37 51 L39 59" stroke="#8b5a25" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
      <div className="cuckoo-speech" role="status">
        {mood === 'happy'
          ? 'You found it! Thank you!'
          : mood === 'thinking'
            ? 'Almost. Let’s take another look.'
            : 'Help me find the fake in my nest...'}
      </div>
    </div>
  );
}
