"use client";

import React, {useEffect, useState} from "react";

export type PageStackProps = {
  children?: React.ReactNode;
  items?: React.ReactNode[];
  className?: string;
  dark?: boolean;
  autoPlayInterval?: number;
  ariaLabel?: string;
};

export const PageStack = ({
  children,
  items,
  className = "",
  dark = false,
  autoPlayInterval = 5000,
  ariaLabel = "Interactive layered feature cards",
}: PageStackProps) => {
  const cardList = items && items.length > 0
    ? items
    : React.Children.toArray(children).filter(Boolean);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const totalCards = cardList.length;
  const canRotate = totalCards > 1 && autoPlayInterval > 0;

  const select = (index: number) => {
    setIsPaused(true);
    setActiveIndex((index + totalCards) % totalCards);
  };

  useEffect(() => {
    if (!canRotate || isPaused || hovered) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const sync = () => {
      window.clearInterval(timer);
      if (!motion.matches) {
        timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % totalCards), autoPlayInterval);
      }
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      window.clearInterval(timer);
    };
  }, [canRotate, autoPlayInterval, totalCards, isPaused, hovered]);

  // Backward compatibility & single-card fallback
  if (totalCards <= 1) {
    return (
      <div className={`relative inline-block w-full ${className}`}>
        {/* Back Layer - Teal Outline */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 translate-x-2 -translate-y-2 rounded-xl border sm:translate-x-3 sm:-translate-y-3 ${
            dark ? "border-teal/40 bg-teal/5" : "border-teal/30 bg-teal/[0.03]"
          }`}
        />

        {/* Middle Layer - Indigo Outline */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 translate-x-1 -translate-y-1 rounded-xl border sm:translate-x-1.5 sm:-translate-y-1.5 ${
            dark ? "border-indigo/50 bg-indigo/10" : "border-indigo/35 bg-indigo/[0.05]"
          }`}
        />

        {/* Front Layer - Primary Content */}
        <div
          className={`relative z-10 overflow-hidden rounded-xl border ${
            dark
              ? "border-white/15 bg-ink text-canvas shadow-[0_20px_56px_rgba(15,17,21,0.25)]"
              : "border-ink/10 bg-paper text-ink shadow-[0_1px_3px_rgba(15,17,21,0.06)]"
          }`}
        >
          {cardList[0] || children}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className={`relative w-full ${dark ? "text-canvas" : "text-ink"} ${className}`}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setIsPaused(true);
      }}
      role="region"
    >
      <div
        className="relative grid grid-cols-1 grid-rows-1"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <button
          aria-label="Show next card"
          className="absolute inset-0 cursor-pointer touch-manipulation rounded-xl focus-visible:ring-4 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          onClick={() => select(activeIndex + 1)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
              event.preventDefault();
              select(activeIndex - 1);
            } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
              event.preventDefault();
              select(activeIndex + 1);
            }
          }}
          type="button"
        />
        {cardList.map((card, index) => {
          const position = (index - activeIndex + totalCards) % totalCards;
          const isActive = position === 0;
          const isMiddle = position === 1;
          const isBack = position === 2;

          let layerClasses = "";
          let contentOpacityClasses = "";

          if (isActive) {
            layerClasses = dark
              ? "z-30 translate-x-0 translate-y-0 scale-100 opacity-100 border-white/15 bg-ink text-canvas shadow-[0_20px_56px_rgba(15,17,21,0.35)]"
              : "z-30 translate-x-0 translate-y-0 scale-100 opacity-100 border-ink/10 bg-paper text-ink shadow-[0_1px_3px_rgba(15,17,21,0.06)]";
            contentOpacityClasses = "opacity-100 transition-opacity duration-300";
          } else if (isMiddle) {
            layerClasses = dark
              ? "z-20 translate-x-1 -translate-y-1 sm:translate-x-1.5 sm:-translate-y-1.5 scale-[0.99] opacity-100 border-indigo/50 bg-indigo/10 text-transparent pointer-events-none"
              : "z-20 translate-x-1 -translate-y-1 sm:translate-x-1.5 sm:-translate-y-1.5 scale-[0.99] opacity-100 border-indigo/35 bg-indigo/[0.05] text-transparent pointer-events-none";
            contentOpacityClasses = "opacity-0 transition-opacity duration-300 pointer-events-none select-none";
          } else if (isBack) {
            layerClasses = dark
              ? "z-10 translate-x-2 -translate-y-2 sm:translate-x-3 sm:-translate-y-3 scale-[0.98] opacity-100 border-teal/40 bg-teal/5 text-transparent pointer-events-none"
              : "z-10 translate-x-2 -translate-y-2 sm:translate-x-3 sm:-translate-y-3 scale-[0.98] opacity-100 border-teal/30 bg-teal/[0.03] text-transparent pointer-events-none";
            contentOpacityClasses = "opacity-0 transition-opacity duration-300 pointer-events-none select-none";
          } else {
            layerClasses = dark
              ? "z-0 translate-x-3 -translate-y-3 sm:translate-x-4 sm:-translate-y-4 scale-95 opacity-0 border-teal/40 bg-teal/5 text-transparent pointer-events-none"
              : "z-0 translate-x-3 -translate-y-3 sm:translate-x-4 sm:-translate-y-4 scale-95 opacity-0 border-teal/30 bg-teal/[0.03] text-transparent pointer-events-none";
            contentOpacityClasses = "opacity-0 transition-opacity duration-300 pointer-events-none select-none";
          }

          return (
            <div
              key={index}
              aria-hidden={!isActive}
              aria-label={`${index + 1} of ${totalCards}`}
              aria-roledescription="slide"
              inert={!isActive}
              role="group"
              className={`pointer-events-none col-start-1 row-start-1 overflow-hidden rounded-xl border transition-[translate,scale,opacity] duration-500 ease-out [&_:is(a,button,input,select,textarea,summary,[tabindex])]:pointer-events-auto ${layerClasses}`}
            >
              <div className={contentOpacityClasses}>
                {card}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 text-sm font-medium">
        {canRotate && (
          <button
            className="min-h-11 min-w-20 cursor-pointer touch-manipulation rounded-md px-2 underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:ring-current motion-reduce:hidden"
            onClick={() => setIsPaused(!isPaused)}
            type="button"
          >
            {isPaused ? "Resume" : "Pause"}<span className="sr-only"> card rotation</span>
          </button>
        )}
        <div className="flex flex-wrap" role="group" aria-label="Choose a card">
          {cardList.map((_, index) => (
            <button
              key={index}
              aria-current={index === activeIndex ? "true" : undefined}
              aria-label={`Show card ${index + 1} of ${totalCards}`}
              className="grid size-11 cursor-pointer touch-manipulation place-items-center rounded-md hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current"
              onClick={() => select(index)}
              type="button"
            >
              <span className={`h-2 rounded-full bg-current ${index === activeIndex ? "w-7" : "w-2 opacity-65"}`} />
            </button>
          ))}
        </div>
        <span aria-live={isPaused || !canRotate ? "polite" : "off"} aria-atomic="true" className="tabular-nums">
          <span className="sr-only">Card </span>{activeIndex + 1} / {totalCards}
        </span>
      </div>
    </div>
  );
};

