"use client";

import type {SiteNavigationProps} from "@/sanity/lib/siteSeo";
import {contactHref} from "@/lib/contact-needs";
import Link from "next/link";
import {SiteLogo} from "./SiteLogo";
import {usePathname} from "next/navigation";
import {Suspense, useContext, useEffect, useRef, useState} from "react";
import styles from "./SiteHeader.module.css";
import {NavigationStatus} from "./NavigationStatus";
import {TunnelMotionContext, tunnelDesktopQuery} from "./home/TunnelMotion";

export function SiteHeader({logoUrl, hasWork, hasInsights}: SiteNavigationProps) {
  const navigation = [
    {href: "/", label: "Home"},
    ...(hasWork ? [{href: "/work", label: "Work"}] : []),
    {href: "/services", label: "Services"},
    {href: "/process", label: "How We Work"},
    ...(hasInsights ? [{href: "/insights", label: "Insights"}] : []),
  ];
  const pathname = usePathname();
  const motion = useContext(TunnelMotionContext);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    if (pathname !== "/") return;
    const sync = () => setAtTop(window.scrollY <= 8);
    sync();
    window.addEventListener("scroll", sync, {passive: true});
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [pathname]);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const contactRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const closeMenu = () => {
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };
    const handleOutside = (event: Event) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    let lastFocused = document.activeElement;
    const handleFocus = (event: FocusEvent) => {
      lastFocused = event.target as Element;
      handleOutside(event);
    };
    const desktop = matchMedia(tunnelDesktopQuery);
    const closeOnDesktop = () => {
      if (!desktop.matches) return;
      const focused = document.activeElement === document.body ? lastFocused : document.activeElement;
      if (menuButtonRef.current === focused ||
          document.getElementById("compact-navigation")?.contains(focused)) {
        contactRef.current?.focus();
      }
      setIsMenuOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("focusin", handleFocus);
    desktop.addEventListener("change", closeOnDesktop);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("focusin", handleFocus);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header data-overlay={pathname === "/" && atTop && !isMenuOpen ? "" : undefined} className={`${styles.header} sticky top-0 z-40 h-14 border-b border-ink/15 bg-canvas lg:h-[72px]`} ref={headerRef}>
      <nav aria-label="Primary navigation" className="relative mx-auto grid h-full w-full max-w-content-wide grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 sm:px-6 lg:grid-cols-[minmax(10rem,1fr)_auto_minmax(10rem,1fr)] lg:px-10">
        <Link aria-label="Chromapages home" className="flex min-h-11 w-24 max-w-full items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal sm:w-28 lg:w-40" href="/" prefetch={pathname === "/" ? false : null}>
          <SiteLogo logoUrl={logoUrl} />
        </Link>

        <ul className="col-start-2 hidden items-center gap-6 text-sm font-medium lg:flex">
          {navigation.map((item) => (
            <li key={item.href}>
              <Link aria-current={pathname === item.href ? "page" : undefined} className="inline-flex min-h-11 items-center text-ink underline-offset-4 aria-[current=page]:text-indigo aria-[current=page]:underline aria-[current=page]:decoration-2 hover:text-teal hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal" href={item.href} prefetch={pathname === item.href ? false : null}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="col-start-2 flex items-center justify-end gap-3 lg:col-start-3">
          <Link aria-current={pathname === "/contact" ? "page" : undefined}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal px-3 text-sm font-semibold text-canvas transition-colors hover:bg-indigo aria-[current=page]:underline aria-[current=page]:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo lg:px-5" href={pathname === "/contact" ? "#contact-form" : contactHref(pathname)} prefetch={pathname === "/contact" ? false : null} onClick={closeMenu} ref={contactRef}>
            Contact <span aria-hidden="true">→</span>
          </Link>
        </div>

        <button
          aria-controls={isMenuOpen ? "compact-navigation" : undefined}
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="col-start-3 inline-grid size-11 place-items-center rounded-lg border border-ink/50 text-ink hover:bg-ink/5 aria-expanded:border-indigo aria-expanded:bg-indigo aria-expanded:text-canvas focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal lg:hidden"
          onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
          ref={menuButtonRef}
          type="button"
        >
          <span aria-hidden="true" className="grid gap-1.5">
            <span className="block h-px w-4 bg-current" />
            <span className="block h-px w-4 bg-current" />
            <span className="block h-px w-4 bg-current" />
          </span>
        </button>

        {isMenuOpen ? (
          <div className={`absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-b border-ink/15 bg-canvas shadow-[0_12px_24px_rgba(15,17,21,0.08)] lg:hidden ${(pathname === "/services" || pathname.startsWith("/services/")) ? styles.servicesMenu : ""}`} id="compact-navigation">
            <ul className="mx-auto grid max-w-main gap-1 px-3 py-4 sm:px-6">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link aria-current={pathname === item.href ? "page" : undefined} className="block rounded-lg px-3 py-3 text-base font-medium text-ink aria-[current=page]:bg-indigo/10 aria-[current=page]:text-indigo aria-[current=page]:underline aria-[current=page]:underline-offset-4 hover:bg-ink/5 hover:text-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal" href={item.href} prefetch={pathname === item.href ? false : null} onClick={closeMenu}>
                    {item.label}
                  </Link>
                </li>
              ))}
              {pathname === "/" && motion && motion.reduced !== null && (
                <li className="mt-2 border-t border-ink/15 pt-2">
                  <button
                    type="button"
                    aria-label="Tunnel motion"
                    aria-pressed={motion.enabled}
                    aria-describedby={motion.reduced ? "tunnel-reduced-motion-note" : undefined}
                    disabled={motion.reduced}
                    className="flex min-h-12 w-full flex-wrap items-center justify-between gap-x-4 rounded-lg px-3 py-2 text-left font-medium text-ink enabled:hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
                    onClick={() => motion.setPaused((paused) => !paused)}
                  >
                    <span>Tunnel motion</span>
                    <span aria-hidden="true">{motion.enabled ? "On" : "Off"}</span>
                  </button>
                  {motion.reduced && (
                    <p id="tunnel-reduced-motion-note" className="px-3 pb-2 text-sm text-ink">
                      Reduced motion is enabled on your device.
                    </p>
                  )}
                </li>
              )}
            </ul>
          </div>
        ) : null}
      </nav>
      <Suspense fallback={null}><NavigationStatus /></Suspense>
    </header>
  );
}
