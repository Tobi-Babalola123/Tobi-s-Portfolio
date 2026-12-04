"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Layers3,
  Sparkles,
  Zap,
} from "lucide-react";
import { useScrollAnimation } from "./use-scroll-animation";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B12]";

const projects = [
  {
    number: "01",
    category: "WEB DESIGN & DEVELOPMENT",
    title: "Digital experiences built to stand out.",
    description:
      "Purposeful website experiences combining refined visual design, responsive development, and thoughtful user journeys.",
    technologies: ["Next.js", "React", "Tailwind CSS"],
    href: "/work",
    featured: true,
  },
  {
    number: "02",
    category: "UI ENGINEERING",
    title: "Interfaces with purpose.",
    description:
      "Clean component systems and polished interactions designed to make digital products feel intuitive.",
    technologies: ["React", "Framer Motion"],
    href: "/work",
    featured: false,
  },
  {
    number: "03",
    category: "PERFORMANCE & CRO",
    title: "Every interaction matters.",
    description:
      "Improving website structure, performance, and user journeys to create more effective digital experiences.",
    technologies: ["CRO", "SEO", "Optimization"],
    href: "/work",
    featured: false,
  },
];

const capabilities = [
  { icon: Code2, label: "Modern development" },
  { icon: Layers3, label: "Thoughtful interfaces" },
  { icon: Zap, label: "Performance focused" },
];

/**
 * Shared cursor-tilt behaviour: spring-smoothed rotation plus the pointer
 * position (as % strings) for a light sheen. Mouse only; off for reduced motion.
 */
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

/* ------------------------------------------------------------------ */
/* Featured visual: floating 3D browser above a perspective floor      */
/* ------------------------------------------------------------------ */
function FeaturedStage({ reduce }: { reduce: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.1 });
  const t = useTilt(8, reduce);

  // Scroll entrance: the browser swings up from a steep angle into its resting pose.
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "center center"],
  });
  const entryX = useTransform(scrollYProgress, [0, 1], [22, 4]);
  const entryY = useTransform(scrollYProgress, [0, 1], [-22, -9]);
  const rotateX = useTransform(
    [entryX, t.rotateX],
    (latest: number[]) => latest[0] + latest[1],
  );
  const rotateY = useTransform(
    [entryY, t.rotateY],
    (latest: number[]) => latest[0] + latest[1],
  );

  const sheen = useMotionTemplate`radial-gradient(420px circle at ${t.gx} ${t.gy}, rgba(163,230,53,0.16), rgba(255,255,255,0.05) 30%, transparent 65%)`;

  return (
    <div
      ref={stageRef}
      onPointerMove={t.onPointerMove}
      onPointerLeave={t.onPointerLeave}
      className="group relative flex min-h-[320px] items-center justify-center overflow-hidden bg-[#0E131D] p-8 sm:min-h-[440px] lg:min-h-[560px]"
    >
      {/* Atmosphere: key light from above */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(163,230,53,0.13),transparent_60%)]"
      />

      {/* Perspective floor receding to the horizon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[55%] [perspective:700px]"
      >
        <div className="h-full origin-bottom [background-size:48px_48px] [background-image:linear-gradient(rgba(163,230,53,0.14)_1px,transparent_1px),linear-gradient(90deg,rgba(163,230,53,0.14)_1px,transparent_1px)] [mask-image:linear-gradient(to_top,#000_5%,transparent_85%)] [-webkit-mask-image:linear-gradient(to_top,#000_5%,transparent_85%)] [transform:rotateX(62deg)]" />
      </div>

      {/* Light pooling on the floor beneath the browser */}
      <div
        aria-hidden="true"
        className="absolute bottom-[8%] left-1/2 h-24 w-[70%] -translate-x-1/2 rounded-full bg-lime-400/10 blur-3xl"
      />

      {/* Idle float */}
      <motion.div
        animate={reduce || !inView ? undefined : { y: [0, -9, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="relative w-full max-w-[520px]"
      >
        {/* Tilt group */}
        <motion.div
          style={{
            rotateX: reduce ? 0 : rotateX,
            rotateY: reduce ? 0 : rotateY,
            transformStyle: "preserve-3d",
            transformPerspective: 1300,
          }}
          className="relative will-change-transform"
        >
          {/* Browser frame (no overflow-hidden: that would flatten the depth layers) */}
          <div className="relative rounded-xl border border-white/15 bg-[#0B0F17] shadow-[0_40px_110px_rgba(0,0,0,0.55)]">
            {/* Glass sheen following the cursor */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
            >
              <motion.div
                style={{ background: sheen }}
                className="absolute inset-0 opacity-50 transition-opacity duration-300 group-hover:opacity-100"
              />
            </div>

            <div
              className="relative flex items-center gap-2 border-b border-white/10 px-4 py-3"
              style={{ transform: "translateZ(10px)" }}
            >
              <span className="h-2 w-2 rounded-full bg-lime-400/80" />
              <span className="h-2 w-2 rounded-full bg-white/20" />
              <span className="h-2 w-2 rounded-full bg-white/20" />

              <div className="mx-auto rounded-md bg-white/[0.05] px-8 py-1 text-[10px] text-slate-400">
                your-next-project.com
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div
                className="relative flex items-center justify-between"
                style={{ transform: "translateZ(16px)" }}
              >
                <div className="text-xs font-bold tracking-widest text-lime-400">
                  STUDIO / 01
                </div>

                <div className="flex gap-3">
                  <span className="h-1 w-5 rounded-full bg-white/50" />
                  <span className="h-1 w-5 rounded-full bg-white/20" />
                  <span className="h-1 w-5 rounded-full bg-white/20" />
                </div>
              </div>

              <div
                className="relative mt-10 sm:mt-14"
                style={{ transform: "translateZ(38px)" }}
              >
                <div className="text-[10px] font-medium tracking-[0.25em] text-lime-400 uppercase">
                  Digital experiences
                </div>

                <div className="mt-4 max-w-sm text-3xl font-semibold leading-[1.05] tracking-[-0.05em] text-white sm:text-5xl">
                  Design with
                  <br />
                  <span className="text-lime-400">intention.</span>
                </div>

                <div className="mt-5 max-w-[240px] text-[11px] leading-5 text-slate-400 sm:text-xs sm:leading-6">
                  Thoughtful digital experiences built for modern brands and
                  ambitious businesses.
                </div>
              </div>

              <div
                className="relative mt-7 flex items-center gap-2"
                style={{ transform: "translateZ(52px)" }}
              >
                <div className="rounded-full bg-lime-400 px-4 py-2 text-[10px] font-bold text-slate-950 shadow-[0_10px_24px_rgba(163,230,53,0.25)]">
                  Explore experience
                </div>

                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white">
                  <ArrowUpRight size={12} />
                </div>
              </div>

              <div
                className="relative mt-12 grid grid-cols-3 gap-2 sm:mt-16"
                style={{ transform: "translateZ(22px)" }}
              >
                <div className="h-14 rounded-lg border border-white/10 bg-white/[0.04] sm:h-20" />
                <div className="h-14 rounded-lg border border-lime-400/20 bg-lime-400/[0.07] sm:h-20" />
                <div className="h-14 rounded-lg border border-white/10 bg-white/[0.04] sm:h-20" />
              </div>
            </div>
          </div>

          {/* Floating badge, closest to the viewer */}
          <div
            className="absolute -bottom-5 -right-3 rounded-xl border border-white/10 bg-[#151C28] px-4 py-3 shadow-[0_24px_50px_rgba(0,0,0,0.5)] sm:-right-6"
            style={{ transform: "translateZ(90px)" }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400/10 text-lime-400">
                <Sparkles size={16} />
              </div>

              <div>
                <p className="text-[11px] font-semibold text-white">
                  Designed with purpose
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Detail in every interaction
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Project card with tilt, sheen and layered depth                     */
/* ------------------------------------------------------------------ */
function ProjectCard({
  project,
  index,
  isVisible,
  reduce,
}: {
  project: (typeof projects)[number];
  index: number;
  isVisible: boolean;
  reduce: boolean;
}) {
  const t = useTilt(6, reduce);
  const sheen = useMotionTemplate`radial-gradient(320px circle at ${t.gx} ${t.gy}, rgba(163,230,53,0.14), transparent 65%)`;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 40, rotateX: 22, scale: 0.95 }}
      animate={isVisible ? { opacity: 1, y: 0, rotateX: 0, scale: 1 } : {}}
      transition={{ duration: 0.85, delay: 0.35 + index * 0.1, ease }}
      style={{ transformPerspective: 1200, transformOrigin: "50% 100%" }}
      className="h-full"
    >
      <motion.div
        onPointerMove={t.onPointerMove}
        onPointerLeave={t.onPointerLeave}
        style={{
          rotateX: reduce ? 0 : t.rotateX,
          rotateY: reduce ? 0 : t.rotateY,
          transformStyle: "preserve-3d",
          transformPerspective: 1000,
        }}
        whileHover={reduce ? undefined : { y: -5 }}
        transition={{ duration: 0.3, ease }}
        className="group h-full will-change-transform"
      >
        <Link
          href={project.href}
          className={`relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.25)] transition-[border-color,background-color,box-shadow] duration-300 [transform-style:preserve-3d] hover:border-lime-400/30 hover:bg-white/[0.05] hover:shadow-[0_35px_80px_rgba(0,0,0,0.45)] ${focusRing}`}
        >
          {/* Clipped light layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            <motion.div
              style={{ background: sheen }}
              className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          </div>

          <div
            className="relative flex items-center justify-between"
            style={{ transform: "translateZ(18px)" }}
          >
            <span className="text-xs font-medium text-lime-400">
              / {project.number}
            </span>

            <ArrowUpRight
              size={17}
              className="text-slate-400 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-lime-400"
            />
          </div>

          <div
            className="relative mt-8"
            style={{ transform: "translateZ(30px)" }}
          >
            <span className="text-[11px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
              {project.category}
            </span>

            <h4 className="mt-3 text-xl font-semibold tracking-tight text-white transition-colors group-hover:text-lime-300">
              {project.title}
            </h4>

            <p className="mt-3 text-sm leading-7 text-slate-400">
              {project.description}
            </p>
          </div>

          <div
            className="relative mt-auto flex flex-wrap gap-2 pt-7"
            style={{ transform: "translateZ(12px)" }}
          >
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-slate-400"
              >
                {tech}
              </span>
            ))}
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

export default function PortfolioBlogSection() {
  const { ref, isVisible } = useScrollAnimation(0.15);
  const reduce = !!useReducedMotion();

  // Scroll depth for background and heading
  const contentRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: contentRef,
    offset: ["start end", "end start"],
  });
  const blobA = useTransform(scrollYProgress, [0, 1], [100, -140]);
  const blobB = useTransform(scrollYProgress, [0, 1], [-70, 120]);
  const headY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const copyY = useTransform(scrollYProgress, [0, 1], [42, -42]);

  // Cursor "stage light"
  const px = useMotionValue(-600);
  const py = useMotionValue(-600);
  const spx = useSpring(px, { stiffness: 80, damping: 22 });
  const spy = useSpring(py, { stiffness: 80, damping: 22 });
  const spot = useMotionTemplate`radial-gradient(560px circle at ${spx}px ${spy}px, rgba(163,230,53,0.09), transparent 65%)`;

  const onSectionMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(e.clientX - r.left);
    py.set(e.clientY - r.top);
  };

  return (
    <section
      ref={ref}
      onPointerMove={onSectionMove}
      className="relative isolate overflow-hidden bg-[#080B12] py-24 text-white sm:py-28 lg:py-36"
    >
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <motion.div
          style={reduce ? undefined : { y: blobA }}
          className="absolute -right-40 top-0 h-[500px] w-[500px] rounded-full bg-lime-400/[0.05] blur-[150px]"
        />
        <motion.div
          style={reduce ? undefined : { y: blobB }}
          className="absolute -left-40 bottom-0 h-[400px] w-[400px] rounded-full bg-blue-500/[0.05] blur-[140px]"
        />

        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,#000,transparent_75%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,#000,transparent_75%)]" />

        {!reduce && (
          <motion.div
            style={{ background: spot }}
            className="absolute inset-0"
          />
        )}
      </div>

      <div
        ref={contentRef}
        className="relative mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16"
      >
        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease }}
          className="grid items-end gap-8 lg:grid-cols-[1fr_0.55fr]"
        >
          <motion.div style={reduce ? undefined : { y: headY }}>
            <div className="mb-8 flex items-center gap-3">
              <span className="h-px w-8 bg-lime-400" />

              <span className="text-xs font-semibold tracking-[0.25em] text-slate-400 uppercase">
                Selected work / 01—03
              </span>
            </div>

            <h2 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-5xl lg:text-[4.5rem]">
              Good design deserves
              <br />
              <span className="text-lime-400">great execution.</span>
            </h2>
          </motion.div>

          <motion.div
            style={reduce ? undefined : { y: copyY }}
            className="max-w-md lg:ml-auto"
          >
            <p className="text-base leading-8 text-slate-400 sm:text-lg">
              A closer look at how design thinking, modern technology, and
              attention to detail come together to create meaningful digital
              experiences.
            </p>

            <Link
              href="/work"
              className={`group mt-7 inline-flex items-center gap-3 rounded-full text-sm font-semibold text-white transition-colors hover:text-lime-300 ${focusRing}`}
            >
              Explore all projects
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 transition-all duration-300 group-hover:border-lime-400/40 group-hover:bg-lime-400 group-hover:text-slate-950">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </motion.div>
        </motion.div>

        {/* Featured project */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.15, ease }}
          className="relative mt-16 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#10151F] shadow-[0_50px_140px_rgba(0,0,0,0.55)] lg:mt-24 lg:rounded-[2rem]"
        >
          {/* Rim light */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-16 top-0 z-10 h-px bg-gradient-to-r from-transparent via-lime-400/60 to-transparent"
          />

          <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
            <FeaturedStage reduce={reduce} />

            {/* Featured description */}
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-lime-400 uppercase">
                  Featured project
                </span>

                <span className="text-xs text-slate-400">01 / 03</span>
              </div>

              <h3 className="mt-8 max-w-lg text-3xl font-semibold leading-[1.1] tracking-[-0.05em] text-white sm:text-4xl lg:text-5xl">
                Turning ideas into
                <span className="text-lime-400"> digital experiences.</span>
              </h3>

              <p className="mt-6 max-w-lg text-sm leading-8 text-slate-400 sm:text-base">
                I approach every project with a balance of creative direction,
                technical precision, and business thinking. The goal is simple:
                build digital experiences that communicate clearly and work
                beautifully.
              </p>

              <div className="mt-9">
                <p className="mb-4 text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Core technologies
                </p>

                <div className="flex flex-wrap gap-2">
                  {["Next.js", "React", "Tailwind CSS", "Framer Motion"].map(
                    (tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-xs font-medium text-slate-300"
                      >
                        {tech}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <Link
                href="/work"
                className={`group mt-10 inline-flex w-fit items-center gap-3 rounded-full bg-lime-400 px-6 py-3.5 text-sm font-semibold text-slate-950 transition-all duration-300 hover:-translate-y-1 hover:bg-lime-300 hover:shadow-[0_14px_40px_rgba(163,230,53,0.25)] ${focusRing}`}
              >
                Explore my projects
                <ArrowUpRight
                  size={17}
                  className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Capabilities strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-12 grid gap-4 border-y border-white/10 py-8 sm:grid-cols-3 sm:gap-8"
        >
          {capabilities.map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.label} className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-lime-400">
                  <Icon size={16} />
                </div>

                <span className="text-sm font-medium text-slate-300">
                  {item.label}
                </span>
              </div>
            );
          })}
        </motion.div>

        {/* Recent work links */}
        <div className="mt-16">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                More than aesthetics
              </span>

              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                What goes into every build.
              </h3>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectCard
                key={project.number}
                project={project}
                index={index}
                isVisible={isVisible}
                reduce={reduce}
              />
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-20 flex flex-col justify-between gap-6 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <p className="max-w-xl text-sm leading-7 text-slate-400">
            Have a project in mind? Let&apos;s create something meaningful
            together.
          </p>

          <a
            href="https://wa.me/2348105333852?text=Hi%2C%20I%20would%20like%20to%20discuss%20a%20website%20project."
            target="_blank"
            rel="noopener noreferrer"
            className={`group inline-flex items-center gap-3 rounded-full text-sm font-semibold text-white transition-colors hover:text-lime-300 ${focusRing}`}
          >
            Start a conversation
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition-all group-hover:border-lime-400/40 group-hover:bg-lime-400 group-hover:text-slate-950">
              <ArrowRight size={16} />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
