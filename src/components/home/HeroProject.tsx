"use client";

import Link from "next/link";
import type {PointerEvent} from "react";

import {PreviewImage} from "@/components/ui/PreviewImage";
import styles from "./HeroProject.module.css";

function tilt(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(min-width: 48rem) and (hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  const link = event.currentTarget;
  const box = link.getBoundingClientRect();
  link.style.setProperty("--turn", `${5 * ((event.clientX - box.left) / box.width - 0.5)}deg`);
  link.style.setProperty("--pitch", `${-4 * ((event.clientY - box.top) / box.height - 0.5)}deg`);
}

export function HeroProject({src, name, href, label}: {src: string; name: string; href: string; label: string}) {
  return (
    <Link
      href={href}
      onPointerMove={tilt}
      className={`${styles.project} group block min-w-0 rounded-xl focus-visible:outline-white! md:mx-2`}
    >
      <span className={styles.scene} aria-hidden="true">
        <span className={styles.window}>
          <span className="flex h-[clamp(23px,2.2vw,32px)] items-center justify-between bg-linear-to-br from-white to-[#d6e3f6] px-[3.4%] text-[11px] font-medium text-[#354962]">
            <span className="ml-2.5 size-1.5 rounded-full bg-[#859cb3] shadow-[-10px_0_#859cb3,10px_0_#859cb3]" />
            Tax planning · English
            <span className="h-px w-5 bg-[#859cb3] shadow-[0_4px_#859cb3]" />
          </span>
          <PreviewImage src={src} alt="" width={1455} height={900} loading="eager"
            sizes="(min-width: 1280px) 532px, (min-width: 768px) 45vw, 94vw" className="h-auto w-full" />
        </span>
      </span>
      <span className="relative mt-3 flex min-h-7 flex-wrap items-center gap-2 text-sm font-semibold wrap-anywhere transition-colors group-hover:text-[#93f1e1] md:mt-5">
        <span className="sr-only">View case study for </span>{name}
        <span className="ml-auto text-xs font-medium text-[#cadcf7]">{label}</span>
        <span aria-hidden="true" className="text-base">↗</span>
      </span>
    </Link>
  );
}
