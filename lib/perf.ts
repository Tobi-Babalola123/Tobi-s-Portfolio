import { useEffect, useState } from "react";

export type PerfTier = "high" | "low";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

/**
 * Rough guess at how much animation the device can afford.
 * "low" = phones, ≤4 cores, ≤4 GB RAM, Data Saver, or 2G.
 */
export function detectPerfTier(): PerfTier {
  if (typeof window === "undefined") return "high";
  const nav = navigator as NavigatorExtras;
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  const saveData = nav.connection?.saveData === true;
  const slowNet = /2g$/.test(nav.connection?.effectiveType ?? "");
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = window.innerWidth < 768;

  if (saveData || slowNet || cores <= 4 || memory <= 4 || (coarse && small)) {
    return "low";
  }
  return "high";
}

/** Same as detectPerfTier, but hydration-safe for use during render. */
export function usePerfTier(): PerfTier {
  const [tier, setTier] = useState<PerfTier>("high");
  useEffect(() => setTier(detectPerfTier()), []);
  return tier;
}

/**
 * Runs `cb` after the page has loaded and the main thread is idle,
 * so heavy setup never competes with first paint / hydration.
 * Returns a cancel function.
 */
export function whenIdle(cb: () => void, maxWaitMs = 3000): () => void {
  let done = false;
  let idleId: number | undefined;
  let fallback: ReturnType<typeof setTimeout> | undefined;
  let cap: ReturnType<typeof setTimeout> | undefined;

  const fire = () => {
    if (done) return;
    done = true;
    cleanup();
    cb();
  };

  const schedule = () => {
    if (done) return;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(fire, { timeout: 1000 });
    } else {
      fallback = setTimeout(fire, 150);
    }
  };

  const cleanup = () => {
    window.removeEventListener("load", schedule);
    if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
    if (fallback) clearTimeout(fallback);
    if (cap) clearTimeout(cap);
  };

  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  // never wait forever on a page with a slow image/font
  cap = setTimeout(fire, maxWaitMs);

  return () => {
    done = true;
    cleanup();
  };
}

/**
 * Watches requestAnimationFrame deltas. If the average frame time over a
 * window is above budget (i.e. the device can't keep up), calls `onSlow`.
 */
export function createFrameMonitor(
  onSlow: () => void,
  budgetMs = 24,
  samples = 60,
) {
  let sum = 0;
  let count = 0;
  let warmup = 30;

  return {
    sample(deltaMs: number) {
      if (deltaMs > 250) return; // tab switch / one-off hitch, ignore
      if (warmup > 0) {
        warmup--;
        return;
      }
      sum += deltaMs;
      count++;
      if (count >= samples) {
        const avg = sum / count;
        sum = 0;
        count = 0;
        if (avg > budgetMs) {
          warmup = 30;
          onSlow();
        }
      }
    },
    reset() {
      sum = 0;
      count = 0;
      warmup = 30;
    },
  };
}
