"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent } from "react";
import styles from "./sticky-services-stack.module.css";

const stackMedia = "(min-width: 56rem) and (min-height: 44rem) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";
const canStack = () => window.matchMedia(stackMedia).matches;
const staticOnServer = () => false;

function subscribe(notify: () => void) {
  const query = window.matchMedia(stackMedia);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

type ServiceStackItem = { slug: string; label: string; headline?: string; summary: string };

type Layout = { ends: number[]; height: number; stickyTop: number };

function ServicePreview({ slug }: { slug: string }) {
  return (
    <svg className={styles.preview} viewBox="0 0 228 112" aria-hidden="true" focusable="false">
      <rect x=".5" y=".5" width="227" height="111" rx="8" className={styles.previewFrame} />
      <path d="M1 19h226" />
      <circle cx="13" cy="10" r="1.5" /><circle cx="20" cy="10" r="1.5" /><circle cx="27" cy="10" r="1.5" />
      <g className={styles.previewInk}>
        {slug === "marketing-websites" ? (
          <><path d="M18 38h75m-75 9h59m-59 9h43m-43 32h48m10 0h48m10 0h48" /><rect x="118" y="33" width="91" height="43" rx="3" /><path d="m119 66 25-18 20 15 17-12 28 17" /><rect x="18" y="65" width="36" height="9" rx="2" className={styles.signal} /></>
        ) : slug === "landing-pages" ? (
          <><rect x="52" y="30" width="124" height="68" rx="4" /><path d="M77 48h74m-62 11h50m-42 8h34M25 64h20m138 0h20" /><rect x="94" y="76" width="40" height="12" rx="3" className={styles.signal} /></>
        ) : slug === "ecommerce" ? (
          <><rect x="17" y="34" width="51" height="40" rx="3" /><rect x="78" y="34" width="51" height="40" rx="3" /><rect x="139" y="34" width="71" height="59" rx="3" /><path d="M17 84h25m36 0h25m45-35h48m-48 10h32m-32 10h40" /><rect x="149" y="77" width="51" height="7" rx="2" className={styles.signal} /></>
        ) : slug === "web-apps" ? (
          <><path d="M52 19v92M17 37h22m-22 12h18m-18 12h24" /><rect x="65" y="34" width="141" height="57" rx="3" /><path d="M65 49h141M81 60h94m-94 10h75m-75 10h85" /><path d="M187 60h8m-8 10h8m-8 10h8" className={styles.signal} /></>
        ) : slug === "ongoing-support" ? (
          <><rect x="22" y="35" width="184" height="59" rx="4" /><path d="M58 49h125m-125 15h94m-94 15h114" /><path d="m34 48 4 4 8-8m-12 19 4 4 8-8m-12 19 4 4 8-8" className={styles.signal} /></>
        ) : (
          <><rect x="22" y="35" width="184" height="59" rx="4" /><path d="M35 50h151m-151 14h127m-127 14h88" /><path d="M181 78h12" className={styles.signal} /></>
        )}
      </g>
    </svg>
  );
}

function ServiceCard({ item, index, last, stacked, progress, layout }: {
  item: ServiceStackItem;
  index: number;
  last: boolean;
  stacked: boolean;
  progress: MotionValue<number>;
  layout: MotionValue<Layout>;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const light = useMotionTemplate`radial-gradient(520px circle at ${x}px ${y}px, var(--spotlight), transparent 70%)`;
  const covered = useTransform(() => {
    const { ends, height, stickyTop } = layout.get();
    const scrolled = progress.get() * height;
    if (last || ends[index] === undefined) return 0;
    const nextTop = ends[index] - scrolled;
    return 1 - Math.min(1, Math.max(0, (nextTop - stickyTop) / 160));
  });
  const scale = useTransform(covered, [0, 1], [1, 0.968]);
  const lift = useTransform(covered, [0, 1], [0, -12]);
  const tint = useTransform(covered, [0, 1], [0, 0.52]);
  const numberY = useTransform(covered, [0, 1], [0, -22]);

  function moveLight(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  }

  return (
    <li className={styles.layer}>
      <motion.article className={styles.card} aria-labelledby={`service-stack-${item.slug}`} onPointerMove={stacked ? moveLight : undefined}
        style={stacked ? { scale, y: lift } : undefined}>
        <motion.div aria-hidden="true" className={styles.spotlight} style={{ backgroundImage: light }} />
        <div className={`cp-container ${styles.inner}`}>
          <motion.span aria-hidden="true" className={styles.index} style={stacked ? { y: numberY } : undefined}>{String(index + 1).padStart(2, "0")}</motion.span>
          {item.headline && <p className={styles.category}>{item.label}</p>}
          <div className={styles.story}>
            <h3 id={`service-stack-${item.slug}`} className={styles.headline}>{item.headline ?? item.label}</h3>
            <ServicePreview slug={item.slug} />
            <p className={styles.summary}>{item.summary}</p>
            <Link href={`/services/${item.slug}`} prefetch={false} className="cp-text-link gap-2">
              Explore {item.label}<ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
        {stacked && <motion.div aria-hidden="true" className={styles.dim} style={{ opacity: tint }} />}
      </motion.article>
    </li>
  );
}

export default function StickyServicesStack({ items }: { items: readonly ServiceStackItem[] }) {
  const list = useRef<HTMLOListElement>(null);
  const focusedLink = useRef<HTMLAnchorElement>(null);
  const [keyboardList, setKeyboardList] = useState(false);
  const stacked = useSyncExternalStore(subscribe, canStack, staticOnServer) && items.length > 1 && !keyboardList;
  const { scrollYProgress } = useScroll({ target: list, offset: ["start start", "end start"] });
  const progress = useSpring(scrollYProgress, { stiffness: 150, damping: 26, mass: 0.25 });
  const layout = useMotionValue<Layout>({ ends: [], height: 0, stickyTop: 0 });
  const bar = useTransform(() => {
    const { ends, height, stickyTop } = layout.get();
    const scrolled = progress.get() * height;
    const distance = ends.at(-2);
    return distance ? Math.max(0, Math.min(1, (scrolled + stickyTop) / distance)) : 0;
  });

  useLayoutEffect(() => {
    const element = list.current;
    if (!element || !stacked) return;
    const cards = Array.from(element.children) as HTMLElement[];
    const measure = () => {
      let end = 0;
      const ends = cards.map((card) => end += card.offsetHeight);
      layout.set({ ends, height: end, stickyTop: Number.parseFloat(getComputedStyle(cards[0]).top) || 0 });
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(element);
    for (const card of cards) observer.observe(card);
    return () => observer.disconnect();
  }, [layout, stacked]);

  useLayoutEffect(() => {
    if (!keyboardList) return;
    focusedLink.current?.scrollIntoView({ block: "center", behavior: "instant" });
    focusedLink.current = null;
  }, [keyboardList]);

  function showFocusedLink({ target }: FocusEvent<HTMLOListElement>) {
    if (stacked && target instanceof HTMLAnchorElement && target.matches(":focus-visible")) {
      focusedLink.current = target;
      setKeyboardList(true);
    }
  }

  return (
    <section id="services" aria-labelledby="services-title" className={`cp-dark ${styles.stack}`} data-stacked={stacked || undefined}>
      <h2 id="services-title" className="sr-only">Website services</h2>
      {stacked && <div aria-hidden="true" className={styles.progress}><motion.div style={{ scaleX: bar }} /></div>}
      <ol ref={list} role="list" onFocusCapture={showFocusedLink}>
        {items.map((item, index) => <ServiceCard key={item.slug} item={item} index={index} last={index === items.length - 1} stacked={stacked} progress={progress} layout={layout} />)}
      </ol>
    </section>
  );
}
