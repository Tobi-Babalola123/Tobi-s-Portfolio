"use client";

import { useEffect, useRef } from "react";
import { createFrameMonitor, detectPerfTier, whenIdle } from "@/lib/perf";

export default function HeroCloth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const host = canvas.parentElement as HTMLElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const lite = detectPerfTier() === "low";

    // ---- tuning knobs ----
    const GRAVITY = 0.28;
    const DAMPING = 0.985;
    const SPREAD = 1.18; // fabric is this much wider than the span it's pinned to (more = deeper pleats)
    const PULL_RADIUS = 170;
    const PULL_HOVER = 0.1;
    const PULL_GRAB = 0.26;
    const PREWARM_STEPS = 160;
    const FADE_START = 0.82; // bottom fade, drawn in-canvas instead of a CSS mask
    const STEP = 1 / 60;

    // ---- quality ladder ----
    // 0 = full, 1 = lighter (fewer solver passes, 30 fps), 2 = frozen frame.
    // Low-end devices start at 1; the frame monitor steps down if the device struggles.
    let quality = lite ? 1 : 0;
    let staticMode = false;
    const iterations = () => (quality === 0 ? 8 : 5);
    const maxSteps = () => (quality === 0 ? 3 : 2);
    const minFrameMs = () => (quality === 0 ? 0 : 1000 / 30 - 2);

    // ---- shade buckets: quads with the same quantised shade share one fill() ----
    const F_LEVELS = 32;
    const S_LEVELS = 6;
    const NB = F_LEVELS * S_LEVELS;
    const bucketColor: string[] = [];
    for (let fi = 0; fi < F_LEVELS; fi++) {
      for (let si = 0; si < S_LEVELS; si++) {
        const f = fi / (F_LEVELS - 1);
        const spec = si / (S_LEVELS - 1);
        const r = 8 + 18 * f + 163 * spec * 0.22;
        const g = 12 + 28 * f + 230 * spec * 0.22;
        const b = 24 + 50 * f + 53 * spec * 0.22;
        bucketColor.push(`rgb(${r | 0},${g | 0},${b | 0})`);
      }
    }
    const bucketCount = new Int32Array(NB);
    const bucketStart = new Int32Array(NB);
    const bucketCursor = new Int32Array(NB);

    let W = 1,
      H = 1,
      dpr = 1,
      cols = 0,
      rows = 0,
      n = 0,
      nq = 0,
      builtW = 0;
    let X = new Float32Array(0),
      Y = new Float32Array(0),
      Z = new Float32Array(0);
    let PX = new Float32Array(0),
      PY = new Float32Array(0),
      PZ = new Float32Array(0);
    let SX = new Float32Array(0),
      SY = new Float32Array(0);
    let pin = new Uint8Array(0);
    let cA = new Int32Array(0),
      cB = new Int32Array(0);
    let cR = new Float32Array(0),
      cK = new Float32Array(0);
    let qBucket = new Uint16Array(0);
    let order = new Int32Array(0);
    let nc = 0;
    let time = 0;
    let radius = PULL_RADIUS;
    let fade: CanvasGradient | null = null;

    // pointer state
    let mx = 0,
      my = 0,
      pvx = 0,
      pvy = 0,
      hasPointer = false,
      down = false;

    const sizeCanvas = () => {
      const rect = host.getBoundingClientRect();
      W = Math.max(1, Math.floor(rect.width));
      H = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fade = ctx.createLinearGradient(0, H * FADE_START, 0, H);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
    };

    const build = () => {
      sizeCanvas();
      builtW = W;

      const small = W < 768;
      cols = small ? 22 : lite ? 30 : 44;
      rows = small ? 16 : lite ? 18 : 26;
      radius = small ? 110 : PULL_RADIUS;
      n = cols * rows;
      nq = (cols - 1) * (rows - 1);

      const dx = (W * SPREAD) / (cols - 1);
      const dy = (H * 1.12) / (rows - 1);
      const pinEvery = small ? 3 : 4;
      const amp = dx * pinEvery * 0.2;

      X = new Float32Array(n);
      Y = new Float32Array(n);
      Z = new Float32Array(n);
      PX = new Float32Array(n);
      PY = new Float32Array(n);
      PZ = new Float32Array(n);
      SX = new Float32Array(n);
      SY = new Float32Array(n);
      pin = new Uint8Array(n);
      qBucket = new Uint16Array(nq);
      order = new Int32Array(nq);

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const pinned = j === 0 && (i % pinEvery === 0 || i === cols - 1);
          X[k] = (i * dx) / SPREAD;
          Y[k] = j * dy;
          Z[k] = pinned ? 0 : amp * Math.sin((Math.PI * i) / pinEvery);
          PX[k] = X[k];
          PY[k] = Y[k];
          PZ[k] = Z[k];
          pin[k] = pinned ? 1 : 0;
        }
      }

      // constraints: structural + shear + weak bend
      const list: number[][] = [];
      const add = (
        i1: number,
        j1: number,
        i2: number,
        j2: number,
        kk: number,
      ) => {
        if (i2 >= cols || j2 >= rows) return;
        const rest = Math.hypot((i2 - i1) * dx, (j2 - j1) * dy);
        list.push([j1 * cols + i1, j2 * cols + i2, rest, kk]);
      };
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          add(i, j, i + 1, j, 1);
          add(i, j, i, j + 1, 1);
          add(i, j, i + 1, j + 1, 0.6);
          if (i > 0) add(i, j, i - 1, j + 1, 0.6);
          add(i, j, i + 2, j, 0.25);
          add(i, j, i, j + 2, 0.25);
        }
      }
      nc = list.length;
      cA = new Int32Array(nc);
      cB = new Int32Array(nc);
      cR = new Float32Array(nc);
      cK = new Float32Array(nc);
      list.forEach((c, q) => {
        cA[q] = c[0];
        cB[q] = c[1];
        cR[q] = c[2];
        cK[q] = c[3];
      });
    };

    const simulate = () => {
      const t = time;
      for (let k = 0; k < n; k++) {
        if (pin[k]) continue;
        const vx = (X[k] - PX[k]) * DAMPING;
        const vy = (Y[k] - PY[k]) * DAMPING;
        const vz = (Z[k] - PZ[k]) * DAMPING;
        PX[k] = X[k];
        PY[k] = Y[k];
        PZ[k] = Z[k];
        const bz =
          Math.sin(t * 0.9 + X[k] * 0.006 + Y[k] * 0.004) * 0.04 +
          Math.sin(t * 0.37 + Y[k] * 0.01) * 0.03;
        const bx = Math.sin(t * 0.5 + Y[k] * 0.005) * 0.015;
        X[k] += vx + bx;
        Y[k] += vy + GRAVITY;
        Z[k] += vz + bz;
      }

      // cursor pull
      if (hasPointer && !reduce) {
        const strength = down ? PULL_GRAB : PULL_HOVER;
        const r2 = radius * radius;
        for (let k = 0; k < n; k++) {
          if (pin[k]) continue;
          const dx = mx - X[k],
            dy = my - Y[k];
          const d2 = dx * dx + dy * dy;
          if (d2 >= r2) continue;
          let w = 1 - Math.sqrt(d2) / radius;
          w *= w;
          X[k] += dx * w * strength + pvx * w * 0.35;
          Y[k] += dy * w * strength + pvy * w * 0.35;
          Z[k] += w * (down ? 3 : 1.2);
        }
      }
      pvx *= 0.9;
      pvy *= 0.9;

      const iters = iterations();
      for (let it = 0; it < iters; it++) {
        for (let q = 0; q < nc; q++) {
          const a = cA[q],
            b = cB[q];
          const dx = X[b] - X[a],
            dy = Y[b] - Y[a],
            dz = Z[b] - Z[a];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d === 0) continue;
          const diff = ((d - cR[q]) / d) * 0.5 * cK[q];
          const ox = dx * diff,
            oy = dy * diff,
            oz = dz * diff;
          const pa = pin[a],
            pb = pin[b];
          if (!pa && !pb) {
            X[a] += ox;
            Y[a] += oy;
            Z[a] += oz;
            X[b] -= ox;
            Y[b] -= oy;
            Z[b] -= oz;
          } else if (!pa) {
            X[a] += ox * 2;
            Y[a] += oy * 2;
            Z[a] += oz * 2;
          } else if (!pb) {
            X[b] -= ox * 2;
            Y[b] -= oy * 2;
            Z[b] -= oz * 2;
          }
        }
      }
      time += STEP;
    };

    // light
    const L = (() => {
      const x = -0.35,
        y = -0.6,
        z = 0.72,
        m = Math.hypot(x, y, z);
      return [x / m, y / m, z / m];
    })();
    const Hv = (() => {
      const x = L[0],
        y = L[1],
        z = L[2] + 1,
        m = Math.hypot(x, y, z);
      return [x / m, y / m, z / m];
    })();

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2,
        cy = H * 0.3;
      for (let k = 0; k < n; k++) {
        const s = 1 + Z[k] * 0.0006;
        SX[k] = cx + (X[k] - cx) * s;
        SY[k] = cy + (Y[k] - cy) * s;
      }

      // 1) shade every quad and drop it into a bucket
      bucketCount.fill(0);
      const qc = cols - 1;
      let q = 0;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < qc; i++, q++) {
          const a = j * cols + i,
            b = a + 1,
            d = a + cols,
            c = d + 1;
          const ux = X[c] - X[a],
            uy = Y[c] - Y[a],
            uz = Z[c] - Z[a];
          const vx = X[d] - X[b],
            vy = Y[d] - Y[b],
            vz = Z[d] - Z[b];
          let nx = uy * vz - uz * vy;
          let ny = uz * vx - ux * vz;
          let nz = ux * vy - uy * vx;
          const m = Math.hypot(nx, ny, nz) || 1;
          nx /= m;
          ny /= m;
          nz /= m;
          if (nz < 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
          const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          const spec = Math.pow(
            Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]),
            30,
          );
          const f = Math.pow(diffuse, 1.2);
          const bucket =
            Math.round(f * (F_LEVELS - 1)) * S_LEVELS +
            Math.round(spec * (S_LEVELS - 1));
          qBucket[q] = bucket;
          bucketCount[bucket]++;
        }
      }

      // 2) counting sort quads by bucket
      let acc = 0;
      for (let b = 0; b < NB; b++) {
        bucketStart[b] = acc;
        bucketCursor[b] = acc;
        acc += bucketCount[b];
      }
      for (let k = 0; k < nq; k++) order[bucketCursor[qBucket[k]]++] = k;

      // 3) one path + one fill + one stroke per shade (instead of per quad)
      ctx.lineWidth = 0.75;
      ctx.lineJoin = "round";
      for (let b = 0; b < NB; b++) {
        const count = bucketCount[b];
        if (!count) continue;
        const col = bucketColor[b];
        ctx.fillStyle = col;
        ctx.strokeStyle = col;
        ctx.beginPath();
        const end = bucketStart[b] + count;
        for (let k = bucketStart[b]; k < end; k++) {
          const qi = order[k];
          const i = qi % qc;
          const j = (qi / qc) | 0;
          const a = j * cols + i,
            bb = a + 1,
            d = a + cols,
            c = d + 1;
          ctx.moveTo(SX[a], SY[a]);
          ctx.lineTo(SX[bb], SY[bb]);
          ctx.lineTo(SX[c], SY[c]);
          ctx.lineTo(SX[d], SY[d]);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
      }

      // 4) bottom fade (replaces the CSS mask-image)
      if (fade) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = fade;
        ctx.fillRect(0, H * FADE_START, W, H * (1 - FADE_START) + 1);
        ctx.globalCompositeOperation = "source-over";
      }
    };

    // ---- input: handlers only store numbers; layout is read once per frame ----
    let clientX = 0,
      clientY = 0,
      pointerSeen = false,
      pointerMoved = false;
    let rect = host.getBoundingClientRect();
    let rectDirty = false;

    const updatePointer = () => {
      if (!pointerSeen) return;
      if (rectDirty) {
        rect = host.getBoundingClientRect();
        rectDirty = false;
      }
      const x = clientX - rect.left,
        y = clientY - rect.top;
      if (x < 0 || x > W || y < 0 || y > H) {
        hasPointer = false;
        return;
      }
      if (pointerMoved && hasPointer) {
        pvx = x - mx;
        pvy = y - my;
      }
      pointerMoved = false;
      mx = x;
      my = y;
      hasPointer = true;
    };

    const onMove = (e: PointerEvent) => {
      clientX = e.clientX;
      clientY = e.clientY;
      pointerSeen = true;
      pointerMoved = true;
    };
    const onDown = () => {
      if (hasPointer) down = true;
    };
    const onUp = () => {
      down = false;
    };
    const onLeave = () => {
      hasPointer = false;
      pointerSeen = false;
      down = false;
    };
    const onScroll = () => {
      rectDirty = true;
    };

    let inputAttached = false;
    const attachInput = () => {
      if (inputAttached) return;
      inputAttached = true;
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onUp, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    };
    const detachInput = () => {
      if (!inputAttached) return;
      inputAttached = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerleave", onLeave);
    };

    // ---- loop with fixed timestep, paused when hidden, degrades when slow ----
    let raf = 0,
      warmRaf = 0,
      last = 0,
      lastDraw = 0,
      acc = 0,
      running = false,
      ready = false,
      started = false;
    let inView = true,
      tabVisible = true;

    const goStatic = () => {
      staticMode = true;
      running = false;
      cancelAnimationFrame(raf);
      detachInput();
      hasPointer = false;
      if (ready) draw();
    };

    const monitor = createFrameMonitor(() => {
      quality++;
      if (quality >= 2) goStatic();
    });

    const frame = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const delta = now - last;
      last = now;
      monitor.sample(delta);
      if (!running || !ready) return;

      acc += Math.min(0.05, delta / 1000);
      if (now - lastDraw < minFrameMs()) return;
      lastDraw = now;

      updatePointer();
      const cap = maxSteps();
      let steps = 0;
      while (acc >= STEP && steps < cap) {
        simulate();
        acc -= STEP;
        steps++;
      }
      if (acc >= STEP) acc = 0; // drop backlog instead of spiralling
      draw();
    };

    const sync = () => {
      const should = ready && inView && tabVisible && !reduce && !staticMode;
      if (should && !running) {
        running = true;
        last = performance.now();
        lastDraw = 0;
        acc = 0;
        monitor.reset();
        raf = requestAnimationFrame(frame);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    // Prewarm in time-sliced chunks so it never blocks the main thread.
    const warmUp = (onDone: () => void) => {
      cancelAnimationFrame(warmRaf);
      let remaining = PREWARM_STEPS;
      const tick = () => {
        const budgetEnd = performance.now() + 6;
        while (remaining > 0 && performance.now() < budgetEnd) {
          simulate();
          remaining--;
        }
        if (remaining > 0) warmRaf = requestAnimationFrame(tick);
        else onDone();
      };
      warmRaf = requestAnimationFrame(tick);
    };

    const start = () => {
      ready = false;
      build();
      warmUp(() => {
        ready = true;
        draw();
        canvas.style.opacity = "1";
        sync();
      });
    };

    // Don't start until the page has loaded and the browser is idle.
    const cancelIdle = whenIdle(() => {
      started = true;
      start();
      if (!reduce) attachInput();
    });

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        sync();
      },
      { threshold: 0.02 },
    );
    io.observe(host);
    const onVis = () => {
      tabVisible = document.visibilityState === "visible";
      sync();
    };
    document.addEventListener("visibilitychange", onVis);

    // Only rebuild the cloth when the width changes. Height-only changes
    // (mobile URL bar showing/hiding) just resize the canvas.
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      if (!started) return;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        rectDirty = true;
        const w = Math.floor(host.getBoundingClientRect().width);
        if (Math.abs(w - builtW) > 1) {
          start();
        } else {
          sizeCanvas();
          if (ready) draw();
        }
      }, 150);
    });
    ro.observe(host);

    return () => {
      running = false;
      cancelIdle();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(warmRaf);
      if (resizeTimer) clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      detachInput();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-0 transition-opacity duration-1000"
    />
  );
}
