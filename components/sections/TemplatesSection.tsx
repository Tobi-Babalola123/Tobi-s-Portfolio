"use client";

import { useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Layers3,
  Monitor,
  Sparkles,
  Zap,
} from "lucide-react";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#18212C]";

const benefits = [
  "Responsive layouts",
  "Reusable components",
  "Modern UI systems",
  "Clean, maintainable code",
  "Easy customization",
  "Built with Next.js & React",
];

const templateTypes = [
  {
    number: "01",
    name: "Business Websites",
    description: "Professional website foundations for modern businesses.",
    icon: Monitor,
    tags: ["Next.js", "Tailwind CSS"],
  },
  {
    number: "02",
    name: "Landing Pages",
    description:
      "Conversion-focused layouts for products, services and launches.",
    icon: Zap,
    tags: ["React", "Framer Motion"],
  },
  {
    number: "03",
    name: "Digital Interfaces",
    description: "Flexible UI foundations for dashboards and web applications.",
    icon: Layers3,
    tags: ["React", "Reusable UI"],
  },
];

/* ------------------------------------------------------------------ */
/* Deterministic scenery (seeded, rounded: identical on server/client) */
/* ------------------------------------------------------------------ */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const stars = (() => {
  const rng = mulberry32(7);
  return Array.from({ length: 90 }, () => ({
    x: +(rng() * 100).toFixed(2),
    y: +(rng() * 66).toFixed(2),
    s: +(1 + rng() * 1.4).toFixed(1),
    d: +(rng() * 5).toFixed(1),
    o: +(0.4 + rng() * 0.6).toFixed(2),
    twinkle: rng() > 0.62,
  }));
})();

function ridge(
  seed: number,
  base: number,
  amp: number,
  freq: number,
  trees = 0,
) {
  const pts: [number, number][] = [];
  for (let x = 0; x <= 1440; x += 24) {
    const y =
      base -
      (Math.sin(x * freq + seed) * amp +
        Math.sin(x * freq * 2.3 + seed * 1.7) * amp * 0.45 +
        Math.sin(x * freq * 0.45 + seed * 0.6) * amp * 1.2);
    pts.push([x, +y.toFixed(1)]);
  }
  let d =
    "M0 400 " + pts.map(([x, y]) => `L${x} ${y}`).join(" ") + " L1440 400 Z";
  if (trees) {
    const rng = mulberry32(seed * 31 + 5);
    for (let k = 0; k < trees; k++) {
      const x = Math.round(60 + rng() * 1320);
      const y = pts[Math.min(pts.length - 1, Math.round(x / 24))][1];
      const h = Math.round(26 + rng() * 34);
      const w = Math.round(h * 0.38);
      d += ` M${x - w} ${y + 4} L${x} ${y - h} L${x + w} ${y + 4} Z`;
    }
  }
  return d;
}

const RIDGE_FAR = ridge(1, 250, 28, 0.004);
const RIDGE_MID = ridge(2, 300, 30, 0.006);
const RIDGE_NEAR = ridge(4, 352, 20, 0.008, 28);

/* ------------------------------------------------------------------ */
/* Cursor tilt (mouse only)                                            */
/* ------------------------------------------------------------------ */
function useTilt(max: number, reduce: boolean) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 170, damping: 20, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 170, damping: 20, mass: 0.4 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onPointerLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };
  return { rotateX, rotateY, gx, gy, onPointerMove, onPointerLeave };
}

function TemplateCard({
  item,
  reduce,
}: {
  item: (typeof templateTypes)[number];
  reduce: boolean;
}) {
  const Icon = item.icon;
  const t = useTilt(5, reduce);
  const sheen = useMotionTemplate`radial-gradient(340px circle at ${t.gx} ${t.gy}, rgba(255,214,150,0.12), rgba(163,230,53,0.06) 35%, transparent 65%)`;

  return (
    <motion.article
      onPointerMove={t.onPointerMove}
      onPointerLeave={t.onPointerLeave}
      style={{
        rotateX: reduce ? 0 : t.rotateX,
        rotateY: reduce ? 0 : t.rotateY,
        transformStyle: "preserve-3d",
        transformPerspective: 1000,
      }}
      whileHover={reduce ? undefined : { y: -4 }}
      transition={{ duration: 0.3, ease }}
      className="group relative p-6 will-change-transform sm:p-7"
    >
      {/* Card body as its own layer (keeps the 3D element free of overflow/filters) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border border-white/[0.10] bg-[#202B38]/85 shadow-[0_20px_50px_rgba(0,0,0,0.3)] transition-[border-color,background-color] duration-300 group-hover:border-lime-400/30 group-hover:bg-[#253342]/90"
      >
        <motion.div
          style={{ background: sheen }}
          className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        {/* "lights come on" as night falls (--night is driven by scroll) */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(163,230,53,0.13),transparent_65%)] opacity-[var(--night,0)]" />
        <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-lime-300/70 to-transparent opacity-[var(--night,0)]" />
      </div>

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-lime-300 shadow-[0_8px_18px_rgba(0,0,0,0.25)] transition-colors group-hover:border-lime-400/20 group-hover:bg-lime-400/10"
            style={{ transform: "translateZ(28px)" }}
          >
            <Icon size={20} strokeWidth={1.7} />
          </div>

          <div style={{ transform: "translateZ(30px)" }}>
            <h4 className="text-lg font-semibold text-white">{item.name}</h4>

            <p className="mt-2 max-w-sm text-sm leading-6 text-white/60">
              {item.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium tracking-wide text-white/65"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <span
          className="text-xs tracking-widest text-white/40"
          style={{ transform: "translateZ(16px)" }}
        >
          {item.number}
        </span>
      </div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */

export default function TemplatesSection() {
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  // 0 when the section reaches the top of the screen, 1 when its bottom reaches the bottom.
  // That is exactly the stretch where the sky stage is pinned: golden hour → night.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const staticP = useMotionValue(0.8); // reduced motion: a still, calm dusk
  const p = reduce ? staticP : scrollYProgress;

  // Sky: night is the base; dusk and golden hour fade out over it
  const skyA = useTransform(p, [0, 0.45], [1, 0]);
  const skyB = useTransform(p, [0, 0.15, 0.55, 0.85], [0, 1, 1, 0]);

  // Sun
  const sunY = useTransform(p, [0, 0.62, 1], ["-24vh", "46vh", "58vh"]);
  const sunScale = useTransform(p, [0, 0.6], [1, 1.3]);
  const sunRed = useTransform(p, [0.15, 0.55], [0, 1]);
  const sunGlow = useTransform(p, [0, 0.55, 0.75], [1, 1, 0]);
  const flare = useTransform(p, [0, 0.2, 0.55, 0.62], [0.5, 0.7, 0.4, 0]);

  // Night
  const starsO = useTransform(p, [0.4, 0.85], [0, 1]);
  const moonY = useTransform(p, [0.55, 1], ["34vh", "-26vh"]);
  const moonO = useTransform(p, [0.55, 0.75], [0, 1]);
  const night = useTransform(p, [0.45, 0.9], [0, 1]);

  // Landscape: colours darken, ridges drift at different depths
  const farFill = useTransform(
    p,
    [0, 0.5, 1],
    ["#6b3f5a", "#2a2640", "#141c2e"],
  );
  const midFill = useTransform(
    p,
    [0, 0.5, 1],
    ["#3d2745", "#1c1c33", "#0f1626"],
  );
  const nearFill = useTransform(
    p,
    [0, 0.5, 1],
    ["#1e1428", "#100f1d", "#080c14"],
  );
  const farY = useTransform(p, [0, 1], [0, -14]);
  const midY = useTransform(p, [0, 1], [0, -30]);
  const nearY = useTransform(p, [0, 1], [0, -46]);

  // Horizon haze
  const warmHaze = useTransform(p, [0, 0.55], [1, 0]);
  const coolHaze = useTransform(p, [0.4, 1], [0, 1]);

  return (
    <motion.section
      ref={sectionRef}
      id="templates"
      style={{ "--night": night } as unknown as MotionStyle}
      className="relative isolate min-h-[150vh] overflow-clip bg-[#18212C] pb-64 pt-24 text-white sm:pb-80 sm:pt-28 lg:pb-[26rem] lg:pt-32"
    >
      {/* Twinkle keyframes (only runs when motion is allowed) */}
      <style>{`
        @keyframes tpl-twinkle { 0%,100% { opacity: var(--o); } 50% { opacity: calc(var(--o) * 0.25); } }
        @media (prefers-reduced-motion: no-preference) {
          .tpl-star-tw { animation: tpl-twinkle 4.5s ease-in-out infinite; }
        }
      `}</style>

      {/* Sky stage: pinned to the screen while the section scrolls past */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* Night (base) */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#080c14_0%,#0e1626_55%,#18212C_100%)]" />

          {/* Dusk */}
          <motion.div
            style={{ opacity: skyB }}
            className="absolute inset-0 bg-[linear-gradient(to_bottom,#131a33_0%,#3a2a52_55%,#9b4a5a_85%,#d9703f_100%)] will-change-[opacity]"
          />

          {/* Golden hour */}
          <motion.div
            style={{ opacity: skyA }}
            className="absolute inset-0 bg-[linear-gradient(to_bottom,#1c2540_0%,#5b3a5e_50%,#e8803a_84%,#f6b45c_100%)] will-change-[opacity]"
          />

          {/* Stars */}
          <motion.div style={{ opacity: starsO }} className="absolute inset-0">
            {stars.map((s, i) => (
              <span
                key={i}
                className={`absolute rounded-full bg-white ${s.twinkle ? "tpl-star-tw" : ""}`}
                style={
                  {
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    width: `${s.s}px`,
                    height: `${s.s}px`,
                    opacity: s.o,
                    "--o": s.o,
                    animationDelay: `${s.d}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </motion.div>

          {/* Moon */}
          <motion.div
            style={{ y: moonY, opacity: moonO }}
            className="absolute left-[24%] top-1/2 -mt-9 h-[72px] w-[72px]"
          >
            <div className="absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(190,205,255,0.22),transparent_65%)]" />
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#f4f6ff,#cfd6f0_60%,#aab4d6)] shadow-[0_0_40px_rgba(190,205,255,0.35)]" />
            <div className="absolute left-[52%] top-[26%] h-3.5 w-3.5 rounded-full bg-[#9aa5cb]/40" />
            <div className="absolute left-[24%] top-[56%] h-5 w-5 rounded-full bg-[#9aa5cb]/35" />
            <div className="absolute left-[58%] top-[62%] h-2.5 w-2.5 rounded-full bg-[#9aa5cb]/40" />
          </motion.div>

          {/* Sun glow, anamorphic streak and disc */}
          <motion.div
            style={{ y: sunY, x: "-50%", opacity: sunGlow }}
            className="absolute left-[70%] top-1/2 -mt-[360px] h-[720px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(255,176,90,0.55),rgba(255,120,60,0.18)_40%,transparent_68%)]"
          />
          <motion.div
            style={{ y: sunY, x: "-50%", opacity: flare }}
            className="absolute left-[70%] top-1/2 h-px w-[80vw] bg-[linear-gradient(to_right,transparent,rgba(255,200,130,0.9),transparent)]"
          />
          <motion.div
            style={{ y: sunY, x: "-50%", scale: sunScale }}
            className="absolute left-[70%] top-1/2 -mt-[60px] h-[120px] w-[120px]"
          >
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,#fffbe6_0%,#ffe08a_45%,#ffb347_100%)] shadow-[0_0_80px_rgba(255,190,100,0.8)]" />
            <motion.div
              style={{ opacity: sunRed }}
              className="absolute inset-0 rounded-full bg-[radial-gradient(circle,#ffb27a_0%,#ff6a3d_60%,#e8452c_100%)] shadow-[0_0_90px_rgba(255,100,60,0.7)]"
            />
          </motion.div>

          {/* Horizon haze */}
          <motion.div
            style={{ opacity: warmHaze }}
            className="absolute inset-x-0 bottom-0 h-[48%] bg-[linear-gradient(to_top,rgba(255,170,80,0.45),rgba(232,128,58,0.12)_50%,transparent)]"
          />
          <motion.div
            style={{ opacity: coolHaze }}
            className="absolute inset-x-0 bottom-0 h-[40%] bg-[linear-gradient(to_top,rgba(60,95,150,0.28),transparent)]"
          />

          {/* Landscape, far to near */}
          <motion.svg
            viewBox="0 0 1440 400"
            preserveAspectRatio="none"
            style={{ y: farY }}
            className="absolute inset-x-0 -bottom-14 h-[calc(42vh+3.5rem)] w-full"
          >
            <motion.path d={RIDGE_FAR} style={{ fill: farFill }} />
          </motion.svg>
          <motion.svg
            viewBox="0 0 1440 400"
            preserveAspectRatio="none"
            style={{ y: midY }}
            className="absolute inset-x-0 -bottom-14 h-[calc(36vh+3.5rem)] w-full"
          >
            <motion.path d={RIDGE_MID} style={{ fill: midFill }} />
          </motion.svg>
          <motion.svg
            viewBox="0 0 1440 400"
            preserveAspectRatio="none"
            style={{ y: nearY }}
            className="absolute inset-x-0 -bottom-14 h-[calc(28vh+3.5rem)] w-full"
          >
            <motion.path d={RIDGE_NEAR} style={{ fill: nearFill }} />
          </motion.svg>

          {/* Scrim: keeps text readable over the bright sky */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,11,18,0.38),rgba(7,11,18,0.18)_50%,rgba(7,11,18,0.42))]" />
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease }}
          className="mb-12"
        >
          <div className="mb-7 inline-flex items-center gap-3">
            <span className="h-px w-8 bg-lime-400" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/60">
              Template collection
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_0.65fr] lg:items-end">
            <div>
              <h2 className="max-w-3xl text-4xl font-semibold leading-[1.06] tracking-[-0.055em] sm:text-5xl lg:text-[4.4rem]">
                Ready-made foundations.
                <br />
                <span className="text-lime-400">Built to launch faster.</span>
              </h2>
            </div>

            <p className="max-w-lg text-[15px] leading-8 text-white/70 sm:text-base lg:ml-auto">
              Carefully crafted website templates and frontend foundations
              designed to help developers, freelancers and businesses spend less
              time starting from scratch and more time building.
            </p>
          </div>
        </motion.div>

        {/* Main content */}
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          {/* Left content */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/25 bg-[#18212C]/60 px-3.5 py-2 text-xs font-medium text-lime-300">
              <Sparkles size={14} />
              Designed for developers
            </div>

            <h3 className="mt-7 max-w-xl text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">
              A better starting point for your next project.
            </h3>

            <p className="mt-4 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
              Skip repetitive setup and start with thoughtfully designed
              interfaces, reusable components and a solid frontend foundation.
              Each template is built with attention to detail, responsiveness
              and real-world usability.
            </p>

            {/* Benefits */}
            <div className="mt-8 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {benefits.map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-400/15 text-lime-300">
                    <span className="text-xs">✓</span>
                  </span>
                  <span className="text-sm text-white/80">{item}</span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <motion.a
                href="/templates"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className={`inline-flex items-center justify-center gap-3 rounded-full bg-lime-400 px-6 py-3.5 text-sm font-semibold text-[#070B12] transition-colors hover:bg-lime-300 ${focusRing}`}
              >
                Explore templates
                <ArrowRight size={16} />
              </motion.a>
            </div>

            <p className="mt-5 text-xs leading-6 text-white/55">
              Built with modern frontend technologies and practical development
              workflows.
            </p>
          </motion.div>

          {/* Right side: Template categories */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.75, ease }}
            className="relative"
          >
            <div className="absolute inset-10 rounded-full bg-lime-400/[0.06] blur-[100px]" />

            <div className="relative space-y-4">
              {templateTypes.map((item, index) => (
                <motion.div
                  key={item.number}
                  initial={reduce ? false : { opacity: 0, y: 28, rotateX: 16 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.8, delay: index * 0.12, ease }}
                  style={{
                    transformPerspective: 1200,
                    transformOrigin: "50% 100%",
                  }}
                >
                  <TemplateCard item={item} reduce={reduce} />
                </motion.div>
              ))}
            </div>

            {/* Technology footer */}
            <div className="relative mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.10] bg-[#202B38]/85 px-6 py-5">
              <div className="flex items-center gap-3">
                <Code2 size={17} className="text-lime-400" />
                <span className="text-xs font-medium uppercase tracking-[0.18em] text-white/65">
                  Built for the modern web
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold text-white/75">
                <span>React</span>
                <span className="text-white/30">/</span>
                <span>Next.js</span>
                <span className="text-white/30">/</span>
                <span>Tailwind</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom link */}
        <div className="mt-16 flex flex-col gap-4 border-t border-white/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/60">
            Thoughtful design. Practical code. Faster development.
          </p>

          <a
            href="/templates"
            className={`inline-flex items-center gap-2 rounded text-sm font-semibold text-lime-400 transition-colors hover:text-lime-300 ${focusRing}`}
          >
            View the collection
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </motion.section>
  );
}
