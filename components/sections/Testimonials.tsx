"use client";

import { useEffect, useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from "framer-motion";
import { Quote, Star, ArrowUpRight } from "lucide-react";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const testimonials = [
  {
    name: "Furkan Kaya",
    company: "Upwork",
    role: "Backend Developer",
    quote:
      "He completed the job exactly as I wanted and on time; a very good employee.",
    tag: "Landing Page Redesign",
    initials: "FK",
  },
  {
    name: "Uma Rajpoot",
    company: "Uma IT Solution",
    role: "Founder",
    quote:
      "Thanks for your support and excellent work. You have done a good job, and I appreciate your continued efforts to improve it.",
    tag: "Product Experience",
    initials: "UR",
  },
  {
    name: "Maya Alvarez",
    company: "Lumen AI",
    role: "VP Product",
    quote:
      "Our dashboard feels incredibly fast and polished now. Highly recommended for any modern product team.",
    tag: "Dashboard UI",
    initials: "MA",
  },
];

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.1,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease },
  },
};

// Cards also tip up out of the page as they enter.
const cardEntranceVariants: Variants = {
  hidden: { opacity: 0, y: 40, rotateX: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: { duration: 0.9, ease },
  },
};

/* ------------------------------------------------------------------ */
/* Liquid: fills the section as you scroll                             */
/*  - 1D wave-equation height field (real ripples that propagate)      */
/*  - three parallax layers with foam line                             */
/*  - a pour stream that splashes into the surface while it rises      */
/*  - cursor disturbs the liquid; scroll speed sloshes it              */
/* ------------------------------------------------------------------ */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function LiquidFill({
  progress,
  reduce,
}: {
  progress: MotionValue<number>;
  reduce: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const host = canvas.parentElement as HTMLElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // ---- tuning knobs ----
    const OVERFILL = 1.08; // >1 so the liquid fully covers the stage at the end
    const FILL_CURVE = 1.8; // higher = stays low longer, then rises faster
    const WAVE_AMP = 7;
    const STREAM_X = 0.82; // pour position across the width (0..1)
    const STREAM_WIDTH = 15;

    const layers = [
      {
        off: -16,
        a: 1.3,
        s: 0.7,
        ph: 1.7,
        f: 0.0,
        top: "rgba(196,181,253,0.30)",
        bot: "rgba(196,181,253,0.16)",
      },
      {
        off: -6,
        a: 1.0,
        s: 1.0,
        ph: 0.0,
        f: 0.6,
        top: "rgba(217,249,157,0.58)",
        bot: "rgba(190,242,100,0.30)",
      },
      {
        off: 0,
        a: 0.9,
        s: 1.25,
        ph: 3.1,
        f: 1.0,
        top: "rgba(190,242,100,0.66)",
        bot: "rgba(163,230,53,0.34)",
      },
    ];

    let W = 1,
      H = 1,
      N = 2,
      dpr = 1;
    let hgt = new Float32Array(2);
    let vel = new Float32Array(2);
    let Y: Float32Array[] = [];
    let t = 0,
      level = 0,
      tilt = 0,
      tiltV = 0;
    let lastScroll = window.scrollY;
    let px = 0,
      py = 0,
      lastPx = 0,
      lastPy = 0,
      hasPointer = false;

    const resize = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, Math.floor(r.width));
      H = Math.max(1, Math.floor(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      N = Math.ceil(W / 8) + 1;
      hgt = new Float32Array(N);
      vel = new Float32Array(N);
      Y = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
    };

    const targetLevel = () => {
      const p = Math.min(1, Math.max(0, progress.get()));
      return Math.pow(p, FILL_CURVE);
    };
    const streamStrength = () =>
      smooth(0.01, 0.08, progress.get()) * (1 - smooth(0.9, 0.985, level));
    const streamX = (animated: boolean) =>
      W * STREAM_X + (animated ? Math.sin(t * 0.6) * 10 : 0);

    const poke = (x: number, amt: number, r = 3) => {
      const c = Math.round((x / W) * (N - 1));
      for (let d = -r * 2; d <= r * 2; d++) {
        const i = c + d;
        if (i < 0 || i >= N) continue;
        vel[i] += amt * Math.exp(-(d * d) / (r * r * 0.8));
      }
    };

    // ---- physics step (fixed 60 Hz) ----
    const step = () => {
      t += 1 / 60;
      level += (targetLevel() - level) * 0.08;

      // scroll speed sloshes the whole surface
      const sy = window.scrollY;
      const dy = sy - lastScroll;
      lastScroll = sy;
      const tt = Math.max(-0.07, Math.min(0.07, -dy * 0.0006));
      tiltV += (tt - tilt) * 0.06;
      tiltV *= 0.88;
      tilt += tiltV;

      // cursor moving through the liquid
      if (hasPointer) {
        const sp = Math.hypot(px - lastPx, py - lastPy);
        const base = H - level * H * OVERFILL + tilt * (px - W / 2);
        if (sp > 0.5 && py > base - 50 && level > 0.02) {
          poke(px, -Math.min(sp * 0.09, 4.5), 3);
        }
        lastPx = px;
        lastPy = py;
      }

      // pour impact
      if (streamStrength() > 0.2) {
        poke(streamX(true), -0.5 - Math.random() * 0.7, 3);
      }

      // wave equation
      const k = 0.22;
      for (let i = 0; i < N; i++) {
        const l = hgt[i > 0 ? i - 1 : i];
        const r = hgt[i < N - 1 ? i + 1 : i];
        vel[i] += (l + r - 2 * hgt[i]) * k - hgt[i] * 0.004;
        vel[i] *= 0.985;
        if (vel[i] > 10) vel[i] = 10;
        else if (vel[i] < -10) vel[i] = -10;
      }
      for (let i = 0; i < N; i++) hgt[i] += vel[i];
    };

    // ---- drawing ----
    const render = (animated: boolean) => {
      ctx.clearRect(0, 0, W, H);
      if (level < 0.003) return;

      const base = H - level * H * OVERFILL;
      const A = animated ? WAVE_AMP : WAVE_AMP * 0.55;
      const colW = W / (N - 1);

      for (let li = 0; li < 3; li++) {
        const L = layers[li];
        const arr = Y[li];
        for (let i = 0; i < N; i++) {
          const x = i * colW;
          arr[i] =
            base +
            L.off +
            tilt * (x - W / 2) +
            (Math.sin(x * 0.011 + t * 1.3 * L.s + L.ph) * A +
              Math.sin(x * 0.023 - t * 0.9 * L.s + L.ph * 2) * A * 0.5 +
              Math.sin(x * 0.0045 + t * 0.5 + L.ph) * A * 1.2) *
              L.a +
            (animated ? hgt[i] * L.f : 0);
        }
      }

      const fillLayer = (li: number) => {
        const L = layers[li];
        const arr = Y[li];
        const g = ctx.createLinearGradient(0, base - 30, 0, H);
        g.addColorStop(0, L.top);
        g.addColorStop(1, L.bot);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, H + 2);
        for (let i = 0; i < N; i++) ctx.lineTo(i * colW, arr[i]);
        ctx.lineTo(W, H + 2);
        ctx.closePath();
        ctx.fill();
      };

      fillLayer(0);
      fillLayer(1);

      // pour stream, falling into the surface
      const sStr = animated ? streamStrength() : 0;
      if (sStr > 0.01) {
        const sx = streamX(true);
        const idx = Math.min(N - 1, Math.max(0, Math.round(sx / colW)));
        const yEnd = Y[2][idx] + 8;
        const w = STREAM_WIDTH * sStr;
        const left: number[][] = [];
        const right: number[][] = [];
        for (let y = -10; y < yEnd; y += 14) {
          const wob = Math.sin(y * 0.025 - t * 9) * 2.2 * sStr;
          const tw = w * (1 + 0.25 * Math.max(0, y / yEnd));
          left.push([sx - tw / 2 + wob, y]);
          right.push([sx + tw / 2 + wob, y]);
        }
        left.push([sx - w / 2, yEnd]);
        right.push([sx + w / 2, yEnd]);
        ctx.beginPath();
        left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        for (let i = right.length - 1; i >= 0; i--)
          ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
        ctx.fillStyle = "rgba(190,242,100,0.72)";
        ctx.fill();
        ctx.beginPath();
        left.forEach(([x, y], i) =>
          i ? ctx.lineTo(x + 2, y) : ctx.moveTo(x + 2, y),
        );
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      fillLayer(2);

      // foam / highlight along the front surface
      const front = Y[2];
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const x = i * colW;
        if (i) ctx.lineTo(x, front[i]);
        else ctx.moveTo(x, front[i]);
      }
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    resize();

    // ---- reduced motion: static liquid that just rises with scroll ----
    if (reduce) {
      const draw = () => {
        level = targetLevel();
        render(false);
      };
      draw();
      const unsub = progress.on("change", draw);
      const ro = new ResizeObserver(() => {
        resize();
        draw();
      });
      ro.observe(host);
      return () => {
        unsub();
        ro.disconnect();
      };
    }

    // ---- animated loop, paused when offscreen / tab hidden ----
    let raf = 0,
      last = 0,
      acc = 0,
      running = false;
    let inView = true,
      tabVisible = true;

    const frame = (now: number) => {
      if (!running) return;
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      let steps = 0;
      while (acc >= 1 / 60 && steps < 3) {
        step();
        acc -= 1 / 60;
        steps++;
      }
      if (steps === 3) acc = 0;
      render(true);
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      const should = inView && tabVisible;
      if (should && !running) {
        running = true;
        last = performance.now();
        lastScroll = window.scrollY;
        raf = requestAnimationFrame(frame);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      hasPointer = x >= 0 && x <= W && y >= 0 && y <= H;
      if (hasPointer) {
        px = x;
        py = y;
      }
    };
    const onDown = () => {
      if (hasPointer && level > 0.02) poke(px, -14, 5);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    io.observe(host);
    const onVis = () => {
      tabVisible = document.visibilityState === "visible";
      sync();
    };
    document.addEventListener("visibilitychange", onVis);

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });
    ro.observe(host);

    sync();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      if (resizeTimer) clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [progress, reduce]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Tilting testimonial card                                            */
/* ------------------------------------------------------------------ */
function TestimonialCard({
  testimonial,
  index,
  reduce,
}: {
  testimonial: (typeof testimonials)[number];
  index: number;
  reduce: boolean;
}) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 170, damping: 20, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 170, damping: 20, mass: 0.4 });
  const rotateY = useTransform(sx, [0, 1], [-7, 7]);
  const rotateX = useTransform(sy, [0, 1], [6, -6]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(360px circle at ${gx} ${gy}, rgba(255,255,255,0.85), rgba(190,242,100,0.18) 35%, transparent 65%)`;

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <motion.div
      variants={reduce ? cardVariants : cardEntranceVariants}
      style={{ transformPerspective: 1200, transformOrigin: "50% 100%" }}
      className="h-full"
    >
      <motion.article
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{
          rotateX: reduce ? 0 : rotateX,
          rotateY: reduce ? 0 : rotateY,
          transformStyle: "preserve-3d",
          transformPerspective: 1000,
        }}
        whileHover={reduce ? undefined : { y: -7 }}
        transition={{ duration: 0.3, ease }}
        className="group relative flex h-full min-h-[360px] flex-col p-7 will-change-transform sm:p-8"
      >
        {/* Glass body. Kept as its own layer: filters on the 3D element itself would flatten its depth. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white/75 shadow-[0_12px_50px_rgba(15,23,42,0.06)] transition-[border-color,box-shadow] duration-500 group-hover:border-lime-300 group-hover:shadow-[0_30px_80px_rgba(15,23,42,0.14)]"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-lime-100/50 via-transparent to-violet-100/50 opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
          <motion.div
            style={{ background: sheen }}
            className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
        </div>

        <div
          className="relative flex items-center justify-between"
          style={{ transform: "translateZ(20px)" }}
        >
          <div className="flex items-center gap-1 text-amber-500">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} size={15} fill="currentColor" strokeWidth={1} />
            ))}
          </div>

          <span className="text-xs font-medium tracking-widest text-slate-400">
            0{index + 1}
          </span>
        </div>

        <div
          className="relative mt-9 flex-1"
          style={{ transform: "translateZ(36px)" }}
        >
          <Quote size={30} strokeWidth={1.5} className="text-lime-600/60" />

          <p className="mt-5 text-[15px] leading-[1.9] text-slate-600">
            “{testimonial.quote}”
          </p>
        </div>

        <div
          className="relative mt-9 border-t border-slate-200 pt-6"
          style={{ transform: "translateZ(24px)" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-lime-200 bg-gradient-to-br from-lime-100 to-violet-100 text-sm font-bold text-slate-700 shadow-[0_8px_18px_rgba(15,23,42,0.08)]">
              {testimonial.initials}
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900">
                {testimonial.name}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {testimonial.role} · {testimonial.company}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {testimonial.tag}
            </span>

            <ArrowUpRight
              size={17}
              className="shrink-0 text-slate-400 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-lime-700"
            />
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

export default function TestimonialsSection() {
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  // 0 when the section is about to be pinned, 1 when its bottom reaches the viewport bottom.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.6", "end end"],
  });

  return (
    <section
      ref={sectionRef}
      className="relative isolate overflow-clip bg-[#F6F7F2] py-24 text-[#111827] sm:py-28 lg:pb-44 lg:pt-32"
    >
      {/* Background gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-lime-300/30 blur-[130px]" />

        <div className="absolute right-[-120px] top-[10%] h-[480px] w-[480px] rounded-full bg-violet-300/25 blur-[140px]" />

        <div className="absolute bottom-[-180px] left-[35%] h-[450px] w-[450px] rounded-full bg-blue-200/30 blur-[140px]" />

        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.025)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      {/* Liquid: a viewport-sized stage that stays pinned while the section scrolls past */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="sticky top-0 h-screen w-full">
          <LiquidFill progress={scrollYProgress} reduce={reduce} />
        </div>
      </div>

      <div className="relative mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Section heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={containerVariants}
          className="grid items-end gap-8 lg:grid-cols-[1fr_0.55fr]"
        >
          <div>
            <motion.div
              variants={cardVariants}
              className="mb-8 flex items-center gap-3"
            >
              <span className="h-px w-8 bg-lime-600" />

              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                Client experiences
              </span>
            </motion.div>

            <motion.h2
              variants={cardVariants}
              className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.06em] text-[#111827] sm:text-5xl lg:text-[4.5rem]"
            >
              Good relationships.
              <br />
              <span className="text-lime-700">Great results.</span>
            </motion.h2>
          </div>

          <motion.p
            variants={cardVariants}
            className="max-w-md text-base leading-8 text-slate-600 lg:ml-auto"
          >
            Every successful project starts with understanding the people behind
            it. Here&apos;s what clients have shared about their experience
            working with me.
          </motion.p>
        </motion.div>

        {/* Testimonial cards */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          variants={containerVariants}
          className="mt-16 grid gap-5 lg:mt-20 lg:grid-cols-3"
        >
          {testimonials.map((testimonial, index) => (
            <TestimonialCard
              key={testimonial.name}
              testimonial={testimonial}
              index={index}
              reduce={reduce}
            />
          ))}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mt-16 flex flex-col justify-between gap-6 border-t border-slate-300/80 pt-8 sm:flex-row sm:items-center"
        >
          <p className="max-w-lg text-sm leading-7 text-slate-700">
            Looking for a thoughtful approach to your next website project?
            Let&apos;s make it happen.
          </p>

          <a
            href="https://wa.me/2348105333852?text=Hi%2C%20I%20would%20like%20to%20discuss%20a%20website%20project."
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex w-fit items-center gap-3 rounded-full text-sm font-semibold text-slate-900 transition-colors hover:text-lime-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-600 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F7F2]"
          >
            Let&apos;s work together
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-400 transition-all duration-300 group-hover:border-lime-500 group-hover:bg-lime-400">
              <ArrowUpRight size={16} />
            </span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
