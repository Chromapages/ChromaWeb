"use client";

import Image from "next/image";
import {useEffect, useRef, type ReactNode} from "react";
import styles from "./HeroProject.module.css";

const colors = ["Ocean", "Sunset", "Lagoon"] as const;

export function HeroProject({children, featured}: {children: ReactNode; featured: ReactNode}) {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scene.current;
    const hero = element?.closest("section");
    if (!element || !hero) return;
    const motion = matchMedia("(min-width: 841px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let x = 0;
    let y = 0;

    const update = () => {
      if (frame || !motion.matches) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const bounds = element.getBoundingClientRect();
        if (bounds.bottom < 0 || bounds.height === 0) return;
        const lift = Math.min(1, Math.max(0, -bounds.top / bounds.height * 1.6));
        const angle = x * 1.25 + lift * 2.25;
        const scale = 1.015 + Math.abs(angle) * .023 + lift * .03;
        element.style.setProperty("--pose", `scale(${scale}) translate(${x * .9}%, ${y * .65 - lift * 1.5}%) rotate(${angle}deg)`);
      });
    };
    const move = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType === "touch") return;
      const bounds = hero.getBoundingClientRect();
      x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
      y = 1 - 2 * (event.clientY - bounds.top) / bounds.height;
      update();
    };
    const reset = () => {
      x = y = 0;
      update();
    };
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    window.addEventListener("scroll", update, {passive: true});
    update();
    return () => {
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section id="desktop-mismatch-title" aria-labelledby="hero-title" className={styles.hero}>
      <div className={styles.wrap}>
        <div className={styles.opening}>
          <div ref={scene} className={styles.scene} aria-hidden="true">
            <picture>
              <source media="(max-width: 599px)" srcSet="/media/tunnel-phone.webp" />
              <Image src="/media/tunnel.webp" alt="" fill unoptimized loading="eager" />
            </picture>
          </div>
          <div className={styles.copy}>{children}</div>
        </div>
        <div className={styles.end}>
          {featured}
          <div role="radiogroup" aria-label="Tunnel color" className={styles.palette}>
            <span className={styles.label}>Try a color</span>
            {colors.map((color) => (
              <input key={color} type="radio" name="tunnel-color" value={color} title={color}
                aria-label={color} defaultChecked={color === "Ocean"} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
