import { useEffect, useRef, useState } from 'react';

export function useCounter(target: number): number {
  const [count, setCount] = useState(target);
  const countRef = useRef(target);

  useEffect(() => {
    const start = countRef.current;
    let step = 0;
    const steps = 20;
    const id = setInterval(() => {
      step += 1;
      const next = Math.round(start + (target - start) * (step / steps));
      setCount(next);
      countRef.current = next;
      if (step >= steps) {
        clearInterval(id);
      }
    }, 15);
    return () => clearInterval(id);
  }, [target]);

  return count;
}
