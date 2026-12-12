"use client";

import {useState} from "react";
import styles from "./HeroGradientBackground.module.css";

export function HeroGradientBackground() {
  const [paused, setPaused] = useState(false);
  if (process.env.NEXT_PUBLIC_CHROMA_STILL_HERO === "1") return null;
  return (
    <>
      <div aria-hidden="true" className={styles.gradient} data-paused={paused} />
      <button type="button" onClick={() => setPaused(!paused)}
        className="absolute right-4 bottom-3 z-20 min-h-11 rounded-lg border border-white/60 bg-ink px-3 text-sm font-semibold text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:hidden">
        {paused ? "Resume background" : "Pause background"}
      </button>
    </>
  );
}
