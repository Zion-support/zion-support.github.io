'use client';

import { useEffect, useRef, useState } from 'react';
import { allServices } from '../data/servicesData';

const ANIMATION_DURATION_MS = 1200;

/** Animate the catalog total and any subsequently loaded statistics. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- React components retain PascalCase for JSX and hook tooling.
export default function ServiceCounter() {
  const [displayed, setDisplayed] = useState(0);
  const [target, setTarget] = useState(() => allServices.length);
  const currentCount = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    fetch('/data/serviceStats.json', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((data: unknown) => {
        if (cancelled || typeof data !== 'object' || data === null || !('total_services' in data)) {
          return;
        }
        const value = data.total_services;
        if (typeof value !== 'number' && typeof value !== 'string') {
          return;
        }
        const total = Number(value);
        if (Number.isSafeInteger(total) && total > 0) {
          setTarget(total);
        }
      })
      .catch(() => {
        // The local catalog total remains available if the request fails or is aborted.
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let frameId: number;
    const initialCount = currentCount.current;
    const startTime = performance.now();

    const tick = (now: number) => {
      if (cancelled) {
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(Math.max(elapsed / ANIMATION_DURATION_MS, 0), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextCount = progress < 1
        ? Math.floor(initialCount + eased * (target - initialCount))
        : target;
      currentCount.current = nextCount;
      setDisplayed(nextCount);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [target]);

  return (
    <span className="font-bold gradient-text tabular-nums">
      {displayed.toLocaleString()}
    </span>
  );
}

