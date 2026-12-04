"use client";

import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Code2,
  LayoutDashboard,
  MonitorSmartphone,
  Search,
  Sparkles,
  Workflow,
} from "lucide-react";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B12]";

const services = [
  {
    number: "01",
    title: "Website Design & Development",
    description:
      "Custom websites designed to make a strong first impression, communicate your value clearly, and turn visitors into customers.",
    deliverables: [
      "Custom responsive design",
      "Next.js & React development",
      "Animations and interactions",
      "SEO-ready structure",
    ],
    ideal: "Businesses, startups, and service providers",
    icon: MonitorSmartphone,
    featured: true,
  },
  {
    number: "02",
    title: "Website Redesign & CRO",
    description:
      "Strategic redesigns for websites that look outdated, lack direction, or aren't generating enough enquiries. Every section has a purpose.",
    deliverables: [
      "Website and UX audit",
      "Conversion-focused layouts",
      "Clear calls to action",
      "Improved user journeys",
    ],
    ideal: "Established businesses looking for better results",
    icon: Search,
  },
  {
    number: "03",
    title: "Custom Web Applications",
    description:
      "Functional digital products that help businesses manage operations, organize information, and deliver better experiences to their users.",
    deliverables: [
      "Dashboards and admin panels",
      "CRM and business tools",
      "Database integration",
      "Responsive application interfaces",
    ],
    ideal: "Growing businesses, SaaS founders, and teams",
    icon: LayoutDashboard,
  },
  {
    number: "04",
    title: "UI/UX & Frontend Engineering",
    description:
      "Thoughtful interface design translated into clean, responsive, and reusable code. Bridging the gap between design concepts and production-ready experiences.",
    deliverables: [
      "Figma to code implementation",
      "Reusable component systems",
      "Interactive UI development",
      "Frontend performance optimization",
    ],
    ideal: "Agencies, founders, and product teams",
    icon: Code2,
  },
];

/* ------------------------------------------------------------------ */
/* Pond ripple                                                         */
/*  - CPU wave-equation height field (ripples spread, reflect, fade)   */
/*  - WebGL2 shader draws the page background through that surface:    */
/*    refraction, specular highlights, caustics, cursor light          */
/*  - Cards (data-ripple-card) tilt and lift as ripples pass beneath   */
/*  Sleeps (no rendering) when the water is still or offscreen.        */
/* ------------------------------------------------------------------ */
const VERT = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uH;
uniform vec2 uRes;
uniform vec2 uTexel;
uniform vec3 uMouse;

const float DISP = 45.0;
const vec3 LIME = vec3(0.639, 0.902, 0.208);

vec3 scene(vec2 p) {
  vec3 bg = vec3(0.0275, 0.0431, 0.0706);
  float d1 = length(p - vec2(uRes.x - 65.0, 305.0));
  bg += LIME * 0.075 * exp(-pow(d1 / 250.0, 2.0));
  float d2 = length(p - vec2(15.0, uRes.y - 175.0));
  bg += vec3(0.231, 0.510, 0.965) * 0.06 * exp(-pow(d2 / 200.0, 2.0));
  vec2 g = abs(fract(p / 72.0 - 0.5) - 0.5) * 72.0;
  float line = 1.0 - smoothstep(0.0, 1.1, min(g.x, g.y));
  bg += vec3(1.0) * 0.045 * line;
  return bg;
}

void main() {
  vec2 p = vUv * uRes;
  float hl = texture(uH, vUv - vec2(uTexel.x, 0.0)).r;
  float hr = texture(uH, vUv + vec2(uTexel.x, 0.0)).r;
  float hu = texture(uH, vUv - vec2(0.0, uTexel.y)).r;
  float hd = texture(uH, vUv + vec2(0.0, uTexel.y)).r;
  float c  = texture(uH, vUv).r;
  vec2 n = vec2(hr - hl, hd - hu);

  // refraction: the page background is sampled through the water surface
  vec3 col = scene(p + n * DISP);

  // crests catch light (caustic-like)
  float lap = hl + hr + hu + hd - 4.0 * c;
  col += LIME * clamp(lap * 3.0, 0.0, 1.0) * 0.12;

  // specular glint
  vec3 N = normalize(vec3(-n * 5.0, 1.0));
  vec3 L = normalize(vec3(-0.4, -0.7, 0.6));
  vec3 Hh = normalize(L + vec3(0.0, 0.0, 1.0));
  float s = max(pow(max(dot(N, Hh), 0.0), 60.0) - pow(Hh.z, 60.0), 0.0);
  col += vec3(0.75, 1.0, 0.45) * s * 0.55;

  // soft light under the cursor
  col += LIME * 0.06 * uMouse.z * exp(-pow(length(p - uMouse.xy) / 180.0, 2.0));

  outColor = vec4(col, 1.0);
}`;

function RippleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = canvas.parentElement as HTMLElement;

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    // ---- tuning knobs ----
    const CELL = 7; // simulation cell size in css px (smaller = finer ripples, more CPU)
    const C2 = 0.28; // wave speed squared (keep < 0.5)
    const DAMP = 0.992; // closer to 1 = ripples last longer
    const IDLE_DROPS = true; // rare, soft raindrops so the water feels alive

    // ---- GL setup ----
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
    const uH = gl.getUniformLocation(prog, "uH");
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTexel = gl.getUniformLocation(prog, "uTexel");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    gl.uniform1i(uH, 0);

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // ---- state ----
    let W = 1,
      H = 1,
      GX = 2,
      GY = 2;
    let h = new Float32Array(4);
    let v = new Float32Array(4);
    let mx = 0,
      my = 0,
      mTx = 0,
      mTy = 0,
      mA = 0,
      mTarget = 0;
    let lastX = 0,
      lastY = 0,
      hasPtr = false;
    let inView = true,
      tabVisible = true;
    let running = false,
      raf = 0,
      last = 0,
      acc = 0,
      quiet = 0;
    let dropTimer: ReturnType<typeof setTimeout> | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    type Card = { el: HTMLElement; x: number; y: number; w: number; h: number };
    let cards: Card[] = [];

    const measure = () => {
      cards = Array.from(
        host.querySelectorAll<HTMLElement>("[data-ripple-card]"),
      ).map((el) => {
        let x = 0,
          y = 0;
        let n: HTMLElement | null = el;
        while (n && n !== host) {
          x += n.offsetLeft;
          y += n.offsetTop;
          n = n.offsetParent as HTMLElement | null;
        }
        return {
          el,
          x: x + el.offsetWidth / 2,
          y: y + el.offsetHeight / 2,
          w: el.offsetWidth,
          h: el.offsetHeight,
        };
      });
    };

    const sample = (x: number, y: number) => {
      const ix = Math.min(GX - 1, Math.max(0, Math.floor((x / W) * GX)));
      const iy = Math.min(GY - 1, Math.max(0, Math.floor((y / H) * GY)));
      return h[iy * GX + ix];
    };
    const clamp = (x: number, a: number, b: number) =>
      Math.min(b, Math.max(a, x));

    const applyCards = (flat: boolean) => {
      for (const c of cards) {
        if (flat) {
          c.el.style.transform = "";
          c.el.style.setProperty("--rip", "0");
          continue;
        }
        const dx = c.w * 0.3;
        const dy = c.h * 0.3;
        const hl = sample(c.x - dx, c.y);
        const hr = sample(c.x + dx, c.y);
        const ht = sample(c.x, c.y - dy);
        const hb = sample(c.x, c.y + dy);
        const hc = sample(c.x, c.y);
        const ry = clamp(-(hr - hl) * 30, -5, 5);
        const rx = clamp((hb - ht) * 30, -5, 5);
        const tz = clamp(hc * 26, -16, 16);
        const a = Math.min(
          1,
          (Math.abs(hr - hl) + Math.abs(hb - ht) + Math.abs(hc)) * 5,
        );
        c.el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(${tz.toFixed(1)}px)`;
        c.el.style.setProperty("--rip", a.toFixed(3));
      }
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, Math.floor(r.width));
      H = Math.max(1, Math.floor(r.height));
      let scale = Math.min(window.devicePixelRatio || 1, 1.25);
      while (W * H * scale * scale > 3.0e6 && scale > 0.6) scale -= 0.1;
      canvas.width = Math.floor(W * scale);
      canvas.height = Math.floor(H * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);

      GX = Math.ceil(W / CELL);
      GY = Math.ceil(H / CELL);
      h = new Float32Array(GX * GY);
      v = new Float32Array(GX * GY);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GX, GY, 0, gl.RED, gl.FLOAT, h);
      gl.uniform2f(uRes, W, H);
      gl.uniform2f(uTexel, 1 / GX, 1 / GY);
      measure();
    };

    const poke = (x: number, y: number, amp: number, rad: number) => {
      const cx = (x / W) * GX;
      const cy = (y / H) * GY;
      const R = Math.ceil(rad * 2.2);
      for (let j = -R; j <= R; j++) {
        const yy = Math.round(cy) + j;
        if (yy < 0 || yy >= GY) continue;
        for (let i = -R; i <= R; i++) {
          const xx = Math.round(cx) + i;
          if (xx < 0 || xx >= GX) continue;
          const dx = xx - cx;
          const dy = yy - cy;
          h[yy * GX + xx] += amp * Math.exp(-(dx * dx + dy * dy) / (rad * rad));
        }
      }
    };

    const step = () => {
      let maxA = 0;
      for (let y = 0; y < GY; y++) {
        const row = y * GX;
        for (let x = 0; x < GX; x++) {
          const i = row + x;
          const hc = h[i];
          const l = h[x > 0 ? i - 1 : i];
          const r = h[x < GX - 1 ? i + 1 : i];
          const u = h[y > 0 ? i - GX : i];
          const d = h[y < GY - 1 ? i + GX : i];
          v[i] = (v[i] + (l + r + u + d - 4 * hc) * C2) * DAMP;
        }
      }
      for (let i = 0; i < h.length; i++) {
        let nh = h[i] + v[i];
        if (nh > 1.5) nh = 1.5;
        else if (nh < -1.5) nh = -1.5;
        h[i] = nh;
        const a = nh < 0 ? -nh : nh;
        if (a > maxA) maxA = a;
      }
      return maxA;
    };

    const draw = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GX, GY, gl.RED, gl.FLOAT, h);
      gl.uniform3f(uMouse, mx, my, mA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      if (!running) return;
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      let maxA = 0;
      let frames = 0;
      while (acc >= 1 / 60 && frames < 2) {
        maxA = Math.max(maxA, step(), step());
        acc -= 1 / 60;
        frames++;
      }
      if (frames === 2) acc = 0;

      mx += (mTx - mx) * 0.25;
      my += (mTy - my) * 0.25;
      mA += (mTarget - mA) * 0.08;
      const glowBusy = Math.abs(mTarget - mA) > 0.01;

      draw();
      applyCards(false);

      if (maxA < 0.002 && !glowBusy) quiet++;
      else quiet = 0;

      if (quiet > 90) {
        // water is still: settle to a perfectly flat frame and sleep
        h.fill(0);
        v.fill(0);
        draw();
        applyCards(true);
        running = false;
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      quiet = 0;
      if (!running && inView && tabVisible) {
        running = true;
        last = performance.now();
        acc = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    // ---- input ----
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x >= 0 && x <= W && y >= 0 && y <= H;
      if (!inside) {
        if (hasPtr) {
          hasPtr = false;
          mTarget = 0;
          wake();
        }
        return;
      }
      if (hasPtr) {
        const dist = Math.hypot(x - lastX, y - lastY);
        if (dist > 0.5) {
          const steps = Math.max(1, Math.ceil(dist / CELL));
          const amp = -(0.035 + Math.min(dist, 60) * 0.0012);
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            poke(lastX + (x - lastX) * t, lastY + (y - lastY) * t, amp, 2.2);
          }
        }
      } else {
        mx = x;
        my = y;
      }
      hasPtr = true;
      lastX = x;
      lastY = y;
      mTx = x;
      mTy = y;
      mTarget = e.pointerType === "mouse" ? 1 : 0;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || x > W || y < 0 || y > H) return;
      poke(x, y, -0.9, 3.5);
      wake();
    };
    const onLeave = () => {
      hasPtr = false;
      mTarget = 0;
      wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        if (inView) wake();
        else {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0 },
    );
    io.observe(host);

    const onVis = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible) wake();
      else {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    const ro = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        draw();
        wake();
      }, 150);
    });
    ro.observe(host);

    const onLoad = () => measure();
    window.addEventListener("load", onLoad);

    const scheduleDrop = () => {
      dropTimer = setTimeout(
        () => {
          if (inView && tabVisible) {
            const r = host.getBoundingClientRect();
            const top = Math.max(0, -r.top) + 80;
            const bot = Math.min(H, window.innerHeight - r.top) - 80;
            if (bot > top) {
              poke(
                Math.random() * W,
                top + Math.random() * (bot - top),
                -0.32,
                3,
              );
              wake();
            }
          }
          scheduleDrop();
        },
        4500 + Math.random() * 4000,
      );
    };

    // first flat frame
    resize();
    draw();
    canvas.style.opacity = "1";
    if (IDLE_DROPS) scheduleDrop();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      if (dropTimer) clearTimeout(dropTimer);
      if (resizeTimer) clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("load", onLoad);
      document.removeEventListener("visibilitychange", onVis);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      applyCards(true);
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      canvas.style.opacity = "0";
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
    />
  );
}

/* ------------------------------------------------------------------ */

const PricingSection = () => {
  const reduce = !!useReducedMotion();

  return (
    <section
      id="services"
      className="relative isolate overflow-hidden bg-[#070B12] py-24 sm:py-28 lg:py-32"
    >
      {/* Static background (also the fallback when WebGL is unavailable) */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:72px_72px] opacity-40" />
        <div className="absolute -right-40 top-20 h-[450px] w-[450px] rounded-full bg-lime-400/[0.06] blur-[140px]" />
        <div className="absolute -left-40 bottom-0 h-[350px] w-[350px] rounded-full bg-blue-500/[0.05] blur-[130px]" />
      </div>

      {/* Water surface: draws the same background, rippling under the cursor */}
      <RippleField />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Section heading */}
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.65fr] lg:items-end">
          <div>
            <div className="mb-7 inline-flex items-center gap-3">
              <span className="h-px w-8 bg-lime-400" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/50">
                What I do
              </span>
            </div>

            <h2 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-white sm:text-5xl lg:text-[4.4rem]">
              More than good design.
              <br />
              <span className="text-lime-400">
                Digital experiences that work.
              </span>
            </h2>
          </div>

          <div className="lg:pb-2">
            <p className="max-w-lg text-[15px] leading-8 text-white/55 sm:text-base">
              I combine strategy, thoughtful design, and modern development to
              build websites and digital products that look exceptional, work
              seamlessly, and help businesses move forward.
            </p>
          </div>
        </div>

        {/* Services */}
        <div className="mt-16 grid gap-5 lg:grid-cols-2">
          {services.map((service, index) => {
            const Icon = service.icon;

            return (
              <motion.div
                key={service.number}
                initial={reduce ? false : { opacity: 0, y: 40, rotateX: 18 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.9, delay: (index % 2) * 0.1, ease }}
                style={{
                  transformPerspective: 1200,
                  transformOrigin: "50% 100%",
                }}
                className="h-full"
              >
                {/* data-ripple-card: this element tilts and lifts as ripples pass beneath it */}
                <article
                  data-ripple-card
                  className="group relative flex h-full flex-col p-7 will-change-transform [transform-style:preserve-3d] sm:p-9"
                >
                  {/* Card body (its own layer so the 3D element has no overflow/filter) */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[1.6rem] border shadow-[0_24px_60px_rgba(0,0,0,0.35)] transition-[border-color,background-color] duration-500 ${
                      service.featured
                        ? "border-lime-400/25 bg-lime-400/[0.055] group-hover:border-lime-400/45"
                        : "border-white/[0.09] bg-white/[0.025] group-hover:border-white/20 group-hover:bg-white/[0.045]"
                    }`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-lime-400/[0.045] via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    {/* brightens as a ripple passes under the card */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(163,230,53,0.14),transparent_70%)] opacity-[var(--rip,0)]" />
                    <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  </div>

                  {/* Top row */}
                  <div
                    className="relative flex items-center justify-between"
                    style={{ transform: "translateZ(26px)" }}
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                        service.featured
                          ? "border-lime-400/20 bg-lime-400/10 text-lime-300"
                          : "border-white/10 bg-white/[0.05] text-white/70"
                      }`}
                    >
                      <Icon size={21} strokeWidth={1.7} />
                    </div>

                    <span className="text-xs font-medium tracking-[0.2em] text-white/40">
                      {service.number}
                    </span>
                  </div>

                  {/* Content */}
                  <div
                    className="relative"
                    style={{ transform: "translateZ(34px)" }}
                  >
                    <h3 className="mt-8 text-2xl font-semibold tracking-tight text-white sm:text-[1.7rem]">
                      {service.title}
                    </h3>

                    <p className="mt-3 max-w-xl text-sm leading-7 text-white/60 sm:text-[15px]">
                      {service.description}
                    </p>
                  </div>

                  {/* Deliverables */}
                  <div
                    className="relative mt-8"
                    style={{ transform: "translateZ(18px)" }}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/45">
                      What&apos;s included
                    </p>

                    <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                      {service.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-white/70"
                        >
                          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-lime-400" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Ideal clients + CTA */}
                  <div
                    className="relative mt-auto"
                    style={{ transform: "translateZ(12px)" }}
                  >
                    <div className="mt-8 border-t border-white/[0.09] pt-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/45">
                        Best suited for
                      </p>

                      <p className="mt-2 text-sm text-white/65">
                        {service.ideal}
                      </p>
                    </div>

                    <a
                      href="#contact"
                      className={`mt-7 inline-flex items-center gap-2 rounded text-sm font-semibold text-white transition-colors hover:text-lime-300 ${focusRing}`}
                    >
                      Discuss a project
                      <ArrowUpRight
                        size={16}
                        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </a>
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom note */}
        <div className="mt-10 flex flex-col gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Sparkles size={16} className="text-lime-400" />
            <p className="text-sm text-white/55">
              Every project is scoped around its goals and requirements.
            </p>
          </div>

          <a
            href="https://wa.me/2348105333852?text=Hi%2C%20I%20would%20like%20to%20discuss%20a%20website%20project."
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded text-sm font-semibold text-lime-400 transition-colors hover:text-lime-300 ${focusRing}`}
          >
            Let&apos;s work together
            <Workflow size={16} />
          </a>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
