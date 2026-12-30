"use client";

import type {SiteNavigationProps} from "@/sanity/lib/siteSeo";
import {contactHref} from "@/lib/contact-needs";
import Link from "next/link";
import {SiteLogo} from "./SiteLogo";
import {usePathname} from "next/navigation";
import {Suspense, useEffect, useRef, useState} from "react";
import styles from "./SiteHeader.module.css";
import {NavigationStatus} from "./NavigationStatus";
import {tunnelDesktopQuery} from "./home/TunnelMotion";

export type SiteHeaderProps = SiteNavigationProps & {portalEnabled?: boolean};

export function SiteHeader({logoUrl, hasWork, hasInsights, portalEnabled}: SiteHeaderProps) {
  const navigation = [
    {href: "/", label: "Home"},
    ...(hasWork ? [{href: "/work", label: "Work"}] : []),
    {href: "/services", label: "Services"},
    {href: "/process", label: "How We Work"},
    ...(hasInsights ? [{href: "/insights", label: "Insights"}] : []),
  ];
  const pathname = usePathname();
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
  const menuRef = useRef<HTMLDialogElement>(null);
  const firstCloseRef = useRef<HTMLButtonElement>(null);
  const lastCloseRef = useRef<HTMLButtonElement>(null);
  const contactRef = useRef<HTMLAnchorElement>(null);
  const contactTarget = pathname === "/contact" ? "#contact-form" : contactHref(pathname);

  function closeMenu() {
    menuRef.current?.close();
    setIsMenuOpen(false);
  }

  useEffect(() => {
    if (!isMenuOpen) return;
    const desktop = matchMedia(tunnelDesktopQuery);
    function closeOnDesktop() {
      if (!desktop.matches) return;
      closeMenu();
      contactRef.current?.focus({preventScroll: true});
    }
    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("popstate", closeMenu);
    window.addEventListener("pagehide", closeMenu);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("popstate", closeMenu);
      window.removeEventListener("pagehide", closeMenu);
    };
  }, [isMenuOpen]);

  return (
    <header data-overlay={pathname === "/" && atTop ? "" : undefined} className={`${styles.header} sticky top-0 z-40 h-14 border-b border-ink/15 bg-canvas lg:h-[72px]`}>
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
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal max-lg:gap-1 px-3 text-sm font-semibold text-canvas transition-colors hover:bg-indigo aria-[current=page]:underline aria-[current=page]:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo lg:px-5" href={contactTarget} prefetch={pathname === "/contact" ? false : null} ref={contactRef}>
            Contact <span aria-hidden="true">→</span>
          </Link>
        </div>

        <button
          aria-controls="compact-navigation"
          aria-expanded={isMenuOpen}
          aria-haspopup="dialog"
          aria-label="Open navigation menu"
          className={`${styles.trigger} col-start-3 inline-flex items-center justify-center gap-2 rounded-lg border border-ink/50 text-sm font-semibold text-ink hover:bg-ink/5 lg:hidden`}
          onClick={(event) => {
            // Give touch browsers a return target for the native dialog.
            event.currentTarget.focus({preventScroll: true});
            menuRef.current?.showModal();
            menuRef.current?.scrollTo(0, 0);
            setIsMenuOpen(true);
          }}
          type="button"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M2 4h16M2 10h16M2 16h16" />
          </svg>
          <span>Menu</span>
        </button>
      </nav>

      <dialog
        aria-label="Site menu"
        className={styles.drawer}
        id="compact-navigation"
        ref={menuRef}
        onClose={(event) => setIsMenuOpen(event.currentTarget.open)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          // Wrap at the ends instead of moving into browser chrome.
          const first = firstCloseRef.current;
          const last = lastCloseRef.current;
          if (event.target === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first)?.focus();
          }
        }}
      >
        <div className={styles.panel}>
          <div className={styles.top}>
            <div className="w-36 max-w-[65%]"><SiteLogo logoUrl={logoUrl} /></div>
            <button type="button" aria-label="Close navigation menu" ref={firstCloseRef} onClick={closeMenu}
              className="grid size-[48px] shrink-0 place-items-center rounded-lg border border-ink/50 hover:bg-ink/5">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="m4 4 12 12M4 16 16 4" />
              </svg>
            </button>
          </div>
          <nav aria-label="Main" className={styles.links}>
            <ul className="my-auto grid gap-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    aria-current={pathname === item.href ? "page" : pathname.startsWith(item.href + "/") ? "location" : undefined}
                    className={styles.destination}
                    href={item.href}
                    prefetch={pathname === item.href ? false : null}
                    onClick={closeMenu}
                  >
                    {item.label}
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m7 4 6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="grid gap-3 border-t border-ink/20 pt-4 text-center font-semibold">
              <Link aria-current={pathname === "/contact" ? "page" : undefined} href={contactTarget}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-lg bg-teal px-3 py-3 text-canvas hover:bg-indigo aria-[current=page]:underline"
                prefetch={pathname === "/contact" ? false : null} onClick={closeMenu}>
                Contact <span aria-hidden="true">→</span>
              </Link>
              {portalEnabled && (
                <Link href="/portal/login" prefetch={false} onClick={closeMenu}
                  className="grid min-h-[52px] place-items-center rounded-lg border border-indigo px-3 py-3 text-indigo hover:bg-indigo/10">
                  Client portal login
                </Link>
              )}
            </div>
          </nav>
          <button type="button" ref={lastCloseRef} onClick={closeMenu}
            className="mt-2 min-h-[48px] rounded-lg px-2 py-2 text-sm font-semibold hover:bg-ink/5">
            Close menu
          </button>
        </div>
      </dialog>
      <Suspense fallback={null}><NavigationStatus /></Suspense>
    </header>
  );
}
