"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

// The three.js chunk is only requested when canRender becomes true.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function isCapable() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches)
    return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4)
    return false;
  return hasWebGL();
}

/** Lightweight CSS stand-in: shown first, and kept for reduced-motion / low-power devices. */
function StaticFallback({ hidden }: { hidden: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 transition-opacity duration-700 ${hidden ? "opacity-0" : "opacity-100"}`}
    >
      {/* sphere with ring */}
      <div className="absolute right-[2%] top-[4%] h-40 w-40">
        <div className="absolute inset-4 rounded-full border border-white/15 bg-[radial-gradient(circle_at_30%_25%,rgba(163,230,53,0.35),rgba(13,27,23,0.7)_55%,rgba(7,10,18,0.9))] shadow-[0_0_60px_rgba(163,230,53,0.12)]" />
        <div className="absolute inset-0 -rotate-[20deg] scale-y-[0.35] rounded-full border border-slate-300/40" />
      </div>
      {/* mini browser */}
      <div className="absolute left-0 top-[46%] w-44 -rotate-3 rounded-xl border border-white/10 bg-[#0c1424]/80 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
        <div className="flex gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
        </div>
        <div className="mt-3 h-2 w-3/4 rounded bg-white/85" />
        <div className="mt-1.5 h-2 w-1/2 rounded bg-white/85" />
        <div className="mt-3 h-1 w-5/6 rounded bg-slate-400/50" />
        <div className="mt-3 h-3 w-12 rounded-full bg-lime-400" />
      </div>
    </div>
  );
}

export default function HeroSceneLoader() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [canRender, setCanRender] = useState(false);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  // Capability check runs after mount => no hydration mismatch.
  useEffect(() => {
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const evaluate = () => {
      if (!isCapable()) {
        setCanRender(false);
        return;
      }
      const start = () => setCanRender(true);
      if ("requestIdleCallback" in window) {
        idle = window.requestIdleCallback(start, { timeout: 1500 });
      } else {
        timer = setTimeout(start, 500);
      }
    };

    evaluate();
    const mq = window.matchMedia("(min-width: 1024px)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", evaluate);
    rm.addEventListener("change", evaluate);
    return () => {
      mq.removeEventListener("change", evaluate);
      rm.removeEventListener("change", evaluate);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Pause when offscreen or tab hidden.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.05,
    });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-16 -inset-y-12 z-20 hidden lg:block"
    >
      <StaticFallback hidden={ready && canRender} />
      {canRender && (
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <SceneBoundary onError={() => setCanRender(false)}>
            <HeroScene
              active={inView && tabVisible}
              onReady={() => setReady(true)}
            />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
