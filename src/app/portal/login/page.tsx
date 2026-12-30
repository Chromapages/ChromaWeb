import type {Metadata} from "next";
import Image from "next/image";
import {clientReturnPath} from "@/lib/client-portal-path";
import {ClientSignIn} from "./ClientSignIn";
import styles from "./login.module.css";

export const metadata: Metadata = {title: "Client sign-in"};

export default async function ClientLogin({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const next = clientReturnPath((await searchParams).next);
  return (
    <div className={styles.screen} data-portal-login>
      <header className={styles.brand}>
        <Image alt="ChromaPages" className={styles.wordmark} height={98} src="/brand/chromapages-logo.svg"
          unoptimized width={486} />
        <svg aria-hidden="true" className={styles.art} fill="none" focusable="false" viewBox="0 0 500 500">
          <defs>
            <linearGradient id="client-frames-rim" x2=".8" y2="1">
              <stop stopColor="#fff" /><stop offset=".4" stopColor="#acfff8" />
              <stop offset=".86" stopColor="#43c7d9" /><stop offset="1" stopColor="#93ffff" />
            </linearGradient>
            <linearGradient id="client-frames-ice" x2=".9" y2=".7">
              <stop stopColor="#86a1ff" /><stop offset=".5" stopColor="#83d7f3" /><stop offset="1" stopColor="#6783e9" />
            </linearGradient>
            <linearGradient id="client-frames-dusk" x2="1" y2=".1">
              <stop stopColor="#c1b8ff" /><stop offset="1" stopColor="#505ec5" />
            </linearGradient>
            <filter id="client-frames-shadow" x="-60%" y="-60%" width="240%" height="240%">
              <feDropShadow dx="0" dy="12" stdDeviation="13" floodColor="#000f57" floodOpacity=".5" />
            </filter>
            <path id="client-frames-outline" d="M76 305V121Q76 85 112 85H296M335 124V308Q335 344 299 344H115"
              strokeLinecap="round" strokeWidth="34" />
          </defs>
          <g filter="url(#client-frames-shadow)" transform="rotate(-16 250 250) translate(0 15)">
            <use href="#client-frames-outline" stroke="url(#client-frames-dusk)" transform="translate(105 84)" />
            <use filter="url(#client-frames-shadow)" href="#client-frames-outline" stroke="url(#client-frames-ice)"
              transform="translate(54 43)" />
            <use filter="url(#client-frames-shadow)" href="#client-frames-outline" stroke="url(#client-frames-rim)" />
          </g>
        </svg>
      </header>
      <div className={styles.content}>
        <ClientSignIn next={next} />
      </div>
    </div>
  );
}
