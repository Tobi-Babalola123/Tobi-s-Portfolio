"use client";

import { useRef, type ComponentType } from "react";
import {
  ArrowUpRight,
  Palette,
  Globe,
  Code2,
  Layers3,
  Search,
  type LucideProps,
} from "lucide-react";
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

type Service = {
  number: string;
  icon: ComponentType<LucideProps>;
  title: string;
  description: string;
  tags: string[];
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const services: Service[] = [
  {
    number: "01",
    icon: Palette,
    title: "UI/UX & Web Design",
    description:
      "Beautiful, intuitive interfaces that communicate your brand's value, build trust, and make every interaction feel effortless.",
    tags: ["Figma", "User Experience", "Visual Design"],
  },
  {
    number: "02",
    icon: Globe,
    title: "Business Websites",
    description:
      "Strategic, conversion-focused websites that turn your online presence into a powerful tool for attracting customers and generating leads.",
    tags: ["Landing Pages", "Business Sites", "CRO"],
  },
  {
    number: "03",
    icon: Code2,
    title: "Web Development",
    description:
      "Modern, scalable web experiences built with clean code, thoughtful architecture, and seamless interactions across devices.",
    tags: ["React", "Next.js", "Tailwind CSS"],
  },
  {
    number: "04",
    icon: Search,
    title: "Performance & SEO",
    description:
      "Technical refinement focused on loading speed, accessibility, search visibility, and delivering a smoother user experience.",
    tags: ["Core Web Vitals", "Technical SEO", "Optimization"],
  },
];

/**
 * One service card.
 * - Outer wrapper: cinematic entrance (tilts up out of the page, perspective).
 * - Inner article: cursor tilt with spring physics, light sheen that follows
 *   the cursor, and content layers sitting at different depths (translateZ).
 * Tilt is mouse-only and is skipped for reduced-motion users.
 */
function ServiceCard({
  service,
  index,
  isInView,
  reduce,
}: {
  service: Service;
  index: number;
  isInView: boolean;
  reduce: boolean;
}) {
  const Icon = service.icon;

  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 170, damping: 20, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 170, damping: 20, mass: 0.4 });

  const rotateY = useTransform(sx, [0, 1], [-9, 9]);
  const rotateX = useTransform(sy, [0, 1], [8, -8]);
  const glareX = useTransform(sx, (v) => `${v * 100}%`);
  const glareY = useTransform(sy, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(380px circle at ${glareX} ${glareY}, rgba(163,230,53,0.2), rgba(255,255,255,0.35) 25%, transparent 65%)`;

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
      initial={reduce ? false : { opacity: 0, y: 60, rotateX: 28, scale: 0.94 }}
      animate={isInView ? { opacity: 1, y: 0, rotateX: 0, scale: 1 } : {}}
      transition={{ duration: 0.9, delay: 0.12 + index * 0.1, ease }}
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
        className="group relative flex h-full min-h-[370px] flex-col rounded-[1.5rem] border border-slate-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_30px_rgba(15,23,42,0.05)] transition-[border-color,box-shadow] duration-300 will-change-transform hover:border-lime-500/40 hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_35px_80px_rgba(15,23,42,0.12)] sm:p-8"
      >
        {/* Clipped background layer (overflow-hidden must not sit on the 3D element itself) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.5rem]"
        >
          <motion.div
            style={{ background: sheen }}
            className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-lime-300/0 blur-3xl transition-colors duration-500 group-hover:bg-lime-300/20" />
        </div>

        {/* Card top */}
        <div
          className="relative flex items-center justify-between"
          style={{ transform: "translateZ(24px)" }}
        >
          <span className="text-xs font-semibold tracking-[0.15em] text-slate-400">
            / {service.number}
          </span>

          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F5F5F0] text-slate-700 shadow-[0_8px_18px_rgba(15,23,42,0.08)] transition-colors duration-300 group-hover:border-lime-400/40 group-hover:bg-lime-400 group-hover:text-slate-950"
            style={{ transform: "translateZ(26px)" }}
          >
            <Icon size={20} strokeWidth={1.7} />
          </div>
        </div>

        {/* Card content */}
        <div
          className="relative mt-12"
          style={{ transform: "translateZ(34px)" }}
        >
          <h3 className="text-xl font-semibold tracking-tight text-[#111827] sm:text-[1.35rem]">
            {service.title}
          </h3>

          <p className="mt-4 text-sm leading-7 text-slate-500">
            {service.description}
          </p>
        </div>

        {/* Card bottom */}
        <div
          className="relative mt-auto pt-10"
          style={{ transform: "translateZ(16px)" }}
        >
          <div className="mb-5 flex flex-wrap gap-2">
            {service.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-medium text-slate-500"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            <span className="text-xs font-semibold tracking-wide text-slate-500 transition-colors group-hover:text-slate-900">
              My expertise
            </span>

            <ArrowUpRight
              size={17}
              className="text-slate-400 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-lime-700"
            />
          </div>
        </div>

        {/* Ground shadow sitting behind the card in 3D space */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 -bottom-5 h-10 rounded-full bg-slate-900/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
          style={{ transform: "translateZ(-40px)" }}
        />
      </motion.article>
    </motion.div>
  );
}

export default function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = !!useReducedMotion();
  const isInView = useInView(sectionRef, {
    once: true,
    amount: 0.15,
  });

  // Scroll-linked depth: background and text drift at different speeds.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const blobA = useTransform(scrollYProgress, [0, 1], [90, -130]);
  const blobB = useTransform(scrollYProgress, [0, 1], [-70, 110]);
  const headY = useTransform(scrollYProgress, [0, 1], [26, -26]);
  const copyY = useTransform(scrollYProgress, [0, 1], [44, -44]);

  // Cursor-driven "stage light" across the section (mouse only).
  const px = useMotionValue(-600);
  const py = useMotionValue(-600);
  const spx = useSpring(px, { stiffness: 80, damping: 22 });
  const spy = useSpring(py, { stiffness: 80, damping: 22 });
  const spot = useMotionTemplate`radial-gradient(520px circle at ${spx}px ${spy}px, rgba(163,230,53,0.16), transparent 65%)`;

  const onSectionMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(e.clientX - r.left);
    py.set(e.clientY - r.top);
  };

  return (
    <section
      id="skills"
      ref={sectionRef}
      onPointerMove={onSectionMove}
      className="relative overflow-hidden bg-[#F5F5F0] py-24 sm:py-28 lg:py-32"
    >
      {/* Background: parallax light layers + overhead key light + cursor stage light */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <motion.div
          style={reduce ? undefined : { y: blobA }}
          className="absolute -right-40 top-0 h-[450px] w-[450px] rounded-full bg-lime-300/10 blur-[130px]"
        />
        <motion.div
          style={reduce ? undefined : { y: blobB }}
          className="absolute -left-40 bottom-0 h-[400px] w-[400px] rounded-full bg-slate-300/20 blur-[130px]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.75),transparent_60%)]" />
        {!reduce && (
          <motion.div
            style={{ background: spot }}
            className="absolute inset-0"
          />
        )}
      </div>

      <div className="relative mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Section introduction */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.75, ease }}
          className="mb-16 grid items-end gap-8 lg:mb-20 lg:grid-cols-[1fr_0.65fr]"
        >
          <motion.div style={reduce ? undefined : { y: headY }}>
            <div className="mb-7 inline-flex items-center gap-3">
              <span className="h-px w-8 bg-lime-600" />
              <span className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
                What I bring to the table
              </span>
            </div>

            <h2 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-[#111827] sm:text-5xl lg:text-[4.25rem]">
              More than just
              <br />
              <span className="text-slate-400">good-looking websites.</span>
            </h2>
          </motion.div>

          <motion.div
            style={reduce ? undefined : { y: copyY }}
            className="max-w-lg lg:ml-auto"
          >
            <p className="text-base leading-8 text-slate-600 sm:text-lg">
              I bring design, strategy, and development together to create
              digital experiences that look exceptional, work seamlessly, and
              help businesses move forward.
            </p>

            <div className="mt-6 flex items-center gap-3 text-sm font-medium text-slate-500">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-400/20 text-lime-800">
                <Layers3 size={15} />
              </span>
              From concept to a fully realized product.
            </div>
          </motion.div>
        </motion.div>

        {/* Services */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {services.map((service, index) => (
            <ServiceCard
              key={service.number}
              service={service}
              index={index}
              isInView={isInView}
              reduce={reduce}
            />
          ))}
        </div>

        {/* Bottom statement */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="mt-12 flex flex-col justify-between gap-5 border-t border-slate-200 pt-7 sm:flex-row sm:items-center"
        >
          <p className="text-sm leading-7 text-slate-500">
            Every project gets a thoughtful blend of design, technology, and
            business strategy.
          </p>

          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-700">
            <span className="h-2 w-2 rounded-full bg-lime-500" />
            Built with purpose. Designed for impact.
          </div>
        </motion.div>
      </div>
    </section>
  );
}
