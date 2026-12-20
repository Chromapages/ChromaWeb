"use client";

import Image from "next/image";
import {useContext, useEffect, useRef, useState, type ReactNode} from "react";
import styles from "./HeroProject.module.css";
import {TunnelMotionContext, tunnelDesktopQuery} from "./TunnelMotion";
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
  const desktopTools = useRef<HTMLDivElement>(null);
  const desktopJump = useRef<HTMLAnchorElement>(null);
  const compactJump = useRef<HTMLAnchorElement>(null);
  const arrowCueUsed = useRef(false);
  const [desktopColor, setColor] = useState<Color>("Ocean");
  const [compact, setCompact] = useState(false);
  const motion = useContext(TunnelMotionContext);
  const {enabled = false, reduced = null, setReduced, setPaused} = motion ?? {};
  const ready = reduced !== null;
  const color = compact ? "Ocean" : desktopColor;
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
    const sync = () => setReduced?.(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      setReduced?.(null);
      setPaused?.(false);
    };
  }, [setPaused, setReduced]);

  useEffect(() => {
    const desktop = matchMedia(tunnelDesktopQuery);
    let lastFocused = document.activeElement;
    const rememberFocus = (event: FocusEvent) => {
      lastFocused = event.target as Element;
    };
    const sync = () => {
      setCompact(!desktop.matches);
      const focused = document.activeElement === document.body ? lastFocused : document.activeElement;
      if (desktop.matches && focused === compactJump.current) {
        desktopJump.current?.focus({preventScroll: true});
      } else if (!desktop.matches && desktopTools.current?.contains(focused)) {
        compactJump.current?.focus({preventScroll: true});
      }
    };
    sync();
    document.addEventListener("focusin", rememberFocus);
    desktop.addEventListener("change", sync);
    return () => {
      document.removeEventListener("focusin", rememberFocus);
      desktop.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const link = compactJump.current;
    const glyph = link?.querySelector("svg");
    if (!compact || !ready || arrowCueUsed.current || !link || !glyph) return;
    arrowCueUsed.current = true;
    if (!enabled || window.scrollY > 0 || document.hidden || link.matches(":focus")) return;

    const events = new AbortController();
    let animation: Animation | undefined;
    const cancel = () => {
      window.clearTimeout(timer);
      animation?.cancel();
      observer.disconnect();
      events.abort();
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) cancel();
    }, {rootMargin: "0px"});
    const timer = window.setTimeout(() => {
      const bounds = link.getBoundingClientRect();
      const menuOpen = document.querySelector('[aria-controls="compact-navigation"][aria-expanded="true"]');
      if (bounds.top < 0 || bounds.bottom > window.innerHeight || menuOpen) {
        cancel();
        return;
      }
      animation = glyph.animate([
        {transform: "translateY(0)", easing: "ease-out"},
        {transform: "translateY(4px)", easing: "ease-out"},
        {transform: "translateY(0)"},
      ], 320);
      animation.addEventListener("finish", cancel, {once: true});
    }, 800);
    observer.observe(link);
    const options = {signal: events.signal, passive: true};
    window.addEventListener("scroll", cancel, options);
    document.addEventListener("focusin", cancel, options);
    document.addEventListener("pointerdown", cancel, options);
    document.addEventListener("visibilitychange", cancel, options);
    return cancel;
  }, [compact, enabled, ready]);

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
    const previousPhotoTravel = photos.map(() => -1);
    const narrow = matchMedia("(max-width:680px)");
    let frame = 0,
      lastFrame = 0,
      displayedTravel: number | undefined,
      previousLift = -1,
      previousWash = -1,
      disposed = false;
    let renderer: ReturnType<typeof createTunnel> = null;
    function fallback() {
      canvas!.removeAttribute("data-ready");
      renderer?.dispose();
      renderer = null;
    }
    const render = (time: number) => {
      frame = 0;
      const scene = host.getBoundingClientRect();
      if (scene.bottom <= 0 || scene.top >= window.innerHeight) {
        displayedTravel = undefined;
        return;
      }
      const bounds = opening.getBoundingClientRect();
      const travel = clamp(-bounds.top / (bounds.height || 1));
      const small = narrow.matches;
      // Ease the artwork over a few frames. The page and project still follow scroll directly.
      const elapsed = Math.min(time - lastFrame, 1000 / 30);
      lastFrame = time;
      const remaining = travel - (displayedTravel ?? travel);
      const lag = Math.max(-0.08, Math.min(0.08, remaining * Math.exp(-elapsed / 42)));
      displayedTravel = Math.abs(lag) < 0.0015 ? travel : travel - lag;
      const lift = (small ? 0.54 : 1) * displayedTravel;
      const wash = smooth((travel - 0.13) / 0.82);
      const top = gallery?.getBoundingClientRect().top ?? 0;
      const height = window.innerHeight;
      const amounts = photos.map((f) =>
        f.matches(":focus-within")
          ? 0
          : smooth((top + (small ? f.offsetTop : 0) - height * (small ? 0.44 : 0.39)) / (height * 0.73)),
      );
      if (wash !== previousWash) {
        previousWash = wash;
        host.style.setProperty("--wash", String(wash));
      }
      if (lift !== previousLift) {
        previousLift = lift;
        host.style.setProperty("--pose", `scale(${1 + lift * 0.75}) rotate(${lift * 14}deg)`);
        if (renderer?.draw(lift, shade.current) && !canvas.hasAttribute("data-ready")) canvas.dataset.ready = "";
      }
      photos.forEach((f, i) => {
        const q = amounts[i];
        if (previousPhotoTravel[i] === q) return;
        previousPhotoTravel[i] = q;
        const side = i ? 1 : -1;
        f.style.transform = q
          ? `perspective(1200px) translate3d(${-side * q * (small ? 2 : 33)}%,${-q * (i ? 8 : 18)}%,0) rotateY(${-side * q * 27}deg) rotateZ(${side * q * 13}deg) scale(${1 - q * (small ? 0.23 : 0.47)})`
          : "none";
      });
      if (displayedTravel !== travel) request();
    };
    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(render);
    };
    const redraw = () => {
      previousLift = -1;
      request();
    };
    const syncRenderer = () => {
      // Narrow screens keep the artwork moving with a transform on the still image.
      if (narrow.matches) {
        fallback();
        return;
      }
      import("./tunnel")
        .then(({createTunnel}) => {
          if (disposed || narrow.matches || renderer) return;
          renderer = createTunnel(canvas);
          redraw();
        })
        .catch(() => {
          if (!disposed) fallback();
        });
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
    narrow.addEventListener("change", syncRenderer, options);
    request();
    syncRenderer();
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
        <a
          className={styles.compactJump}
          ref={compactJump}
          href="#home-standards-project"
          aria-label={projectName ? `View the ${projectName} project` : "View selected work"}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M2 12h19m-8-8 8 8-8 8" transform="rotate(90 12 12)" />
          </svg>
        </a>
        <div className={styles.tools} ref={desktopTools}>
          {ready && (
            <button
              className={styles.motion}
              type="button"
              aria-label="Tunnel motion"
              aria-pressed={enabled}
              disabled={reduced === true}
              onClick={() => setPaused?.((paused) => !paused)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d={enabled ? "M9 8v8m6-8v8" : "M10 8l6 4-6 4z"} />
              </svg>
              <span>Motion {enabled ? "on" : "off"}</span>
            </button>
          )}
          <a className={styles.jump} href="#home-standards-project" ref={desktopJump}>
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
