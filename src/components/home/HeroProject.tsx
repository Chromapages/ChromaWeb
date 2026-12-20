"use client";

import Image from "next/image";
import {useEffect, useRef, useState, type ReactNode} from "react";
import styles from "./HeroProject.module.css";
import type {createTunnel} from "./tunnel";

const hues = {Ocean: 0, Sunset: 0.364, Lagoon: -0.19};
type Color = keyof typeof hues;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smooth(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

export function HeroProject({
  children,
  projectName,
  proof,
}: {
  children: ReactNode;
  projectName?: string | null;
  proof: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState<Color>("Ocean");
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [ready, setReady] = useState(false);
  const enabled = !paused && !reduced;
  const paint = useRef<(() => void) | null>(null);
  const shade = useRef(0);

  // Keep the controls clear of the first-visit notice as its text wraps.
  useEffect(() => {
    const notice = document.querySelector<HTMLElement>("[data-consent-banner]");
    const host = root.current;
    if (!notice || !host) return;
    const resize = new ResizeObserver(() => {
      const height = getComputedStyle(notice).position === "sticky" ? notice.offsetHeight : 0;
      host.style.setProperty("--notice", `${height}px`);
    });
    resize.observe(notice);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      setReady(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    shade.current = hues[color];
    paint.current?.();
  }, [color]);

  useEffect(() => {
    const host = root.current;
    const canvas = host?.querySelector("canvas");
    const opening = host?.querySelector<HTMLElement>("section");
    if (!enabled || !host || !canvas || !opening) return;
    const gallery = host.querySelector<HTMLElement>("[data-gallery]");
    const photos = Array.from(host.querySelectorAll("figure"));
    const narrow = matchMedia("(max-width:680px)");
    let frame = 0,
      previous = -1,
      disposed = false;
    let renderer: ReturnType<typeof createTunnel> = null;
    function fallback() {
      canvas!.removeAttribute("data-ready");
      renderer?.dispose();
      renderer = null;
    }
    const render = () => {
      frame = 0;
      const bounds = opening.getBoundingClientRect();
      const travel = clamp(-bounds.top / (bounds.height || 1));
      const small = narrow.matches;
      const lift = (small ? 0.54 : 1) * travel;
      const top = gallery?.getBoundingClientRect().top ?? 0;
      const height = window.innerHeight;
      const amounts = photos.map((f) =>
        f.matches(":focus-within")
          ? 0
          : smooth((top + (small ? f.offsetTop : 0) - height * (small ? 0.44 : 0.39)) / (height * 0.73)),
      );
      if (lift !== previous) {
        previous = lift;
        host.style.setProperty("--wash", String(smooth((travel - 0.13) / 0.82)));
        host.style.setProperty("--pose", `scale(${1 + lift * 0.75}) rotate(${lift * 14}deg)`);
        if (renderer?.draw(lift, shade.current)) canvas.dataset.ready = "";
      }
      photos.forEach((f, i) => {
        const q = amounts[i],
          side = i ? 1 : -1;
        f.style.transform = q
          ? `perspective(1200px) translate3d(${-side * q * (small ? 2 : 33)}%,${-q * (i ? 8 : 18)}%,0) rotateY(${-side * q * 27}deg) rotateZ(${side * q * 13}deg) scale(${1 - q * (small ? 0.23 : 0.47)})`
          : "none";
      });
    };
    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(render);
    };
    const redraw = () => {
      previous = -1;
      request();
    };
    paint.current = redraw;
    const events = new AbortController();
    const options = {signal: events.signal, passive: true};
    window.addEventListener("scroll", request, options);
    window.addEventListener("resize", redraw, options);
    window.addEventListener("pageshow", redraw, options);
    document.addEventListener("visibilitychange", redraw, options);
    gallery?.addEventListener("focusin", request, options);
    gallery?.addEventListener("focusout", request, options);
    canvas.addEventListener("webglcontextlost", fallback, options);
    request();
    // Keep the still artwork usable while graphics initialize or if WebGL is unavailable.
    import("./tunnel")
      .then(({createTunnel}) => {
        if (disposed) return;
        renderer = createTunnel(canvas);
        redraw();
      })
      .catch(() => {
        if (!disposed) fallback();
      });
    return () => {
      disposed = true;
      events.abort();
      cancelAnimationFrame(frame);
      paint.current = null;
      fallback();
      photos.forEach((f) => f.style.removeProperty("transform"));
      host.style.removeProperty("--wash");
      host.style.removeProperty("--pose");
    };
  }, [enabled, proof]);

  return (
    <div ref={root} data-tunnel={color} className={`${styles.hero} ${enabled ? "" : styles.static}`}>
      <div className={styles.world} aria-hidden="true">
        <div className={styles.scene}>
          <Image className={styles.fallback} src="/media/tunnel.webp" alt="" fill unoptimized loading="eager" />
          <canvas />
          <div className={styles.veil} />
          <div className={styles.wash} />
        </div>
      </div>
      <section id="desktop-mismatch-title" aria-labelledby="hero-title" className={styles.opening}>
        <div className={styles.pitch}>{children}</div>
        <div className={styles.tools}>
          {ready && (
            <button
              className={styles.motion}
              type="button"
              aria-label="Tunnel motion"
              aria-pressed={enabled}
              disabled={reduced}
              onClick={() => setPaused(!paused)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d={enabled ? "M9 8v8m6-8v8" : "M10 8l6 4-6 4z"} />
              </svg>
              <span>Motion {enabled ? "on" : "off"}</span>
            </button>
          )}
          <a className={styles.jump} href="#home-standards-project">
            {projectName ? `Scroll to see ${projectName}` : "Selected work"}
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
            >
              <path d="M2 12h19m-8-8 8 8-8 8" />
            </svg>
          </a>
          {ready && (
            <div className={styles.palette} role="radiogroup" aria-label="Tunnel color">
              <output>{color}</output>
              {(Object.keys(hues) as Color[]).map((name) => (
                <label key={name} title={name}>
                  <input
                    type="radio"
                    name="tunnel-color"
                    value={name}
                    aria-label={name}
                    checked={color === name}
                    onChange={() => setColor(name)}
                  />
                  <span className={styles.swatch} />
                </label>
              ))}
            </div>
          )}
        </div>
      </section>
      {proof}
    </div>
  );
}
