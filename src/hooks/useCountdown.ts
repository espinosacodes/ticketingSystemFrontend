'use client';

import { useEffect, useRef, useState } from 'react';

function computeRemainingSeconds(targetIso: string | null, nowMs: number): number {
  if (!targetIso) return 0;
  const diffMs = new Date(targetIso).getTime() - nowMs;
  return Math.max(0, Math.ceil(diffMs / 1000));
}

export function useCountdown(targetIso: string | null, onExpire?: () => void): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const expiredNotifiedRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredNotifiedRef.current = false;
    if (!targetIso) return;

    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      const remaining = computeRemainingSeconds(targetIso, current);
      if (remaining === 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        onExpireRef.current?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetIso]);

  return computeRemainingSeconds(targetIso, nowMs);
}
