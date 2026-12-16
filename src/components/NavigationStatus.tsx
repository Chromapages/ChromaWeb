"use client";

import {usePathname, useSearchParams} from "next/navigation";
import {useEffect, useState} from "react";
import {createPortal} from "react-dom";

const destinations: Record<string, string> = {
  "/": "Home", "/contact": "Contact", "/process": "How We Work", "/work": "Work",
  "/services": "Services", "/insights": "Insights", "/about": "About",
};

type Notice = {target: URL; library: HTMLElement | null; failed: boolean};

export function NavigationStatus() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let hint: number;
    let timeout: number;
    function clear() {
      window.clearTimeout(hint);
      window.clearTimeout(timeout);
      setNotice(null);
    }
    function begin(href: string | null) {
      clear();
      if (!href) return;
      const target = new URL(href, location.href);
      if (target.origin !== location.origin ||
          (target.pathname === pathname && target.search === location.search)) return;
      const library = pathname === "/insights" && target.pathname === pathname
        ? document.getElementById("library-status") : null;
      const show = (failed: boolean) => setNotice({target, library, failed});
      if (!navigator.onLine) return show(true);
      hint = window.setTimeout(() => show(false), 300);
      timeout = window.setTimeout(() => show(true), 15000);
    }
    function start(event: Event) {
      begin((event as CustomEvent<string | null>).detail);
    }
    function offlineClick(event: MouseEvent) {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin ||
          (link.pathname === pathname && link.search === location.search)) return;
      event.preventDefault();
      begin(link.href);
    }
    function offlineFilters(event: SubmitEvent) {
      const form = event.target;
      if (navigator.onLine || !(form instanceof HTMLFormElement) ||
          !form.closest("#insights-library") || form.method !== "get") return;
      event.preventDefault();
      const target = new URL(form.action);
      for (const [key, value] of new FormData(form)) {
        if (typeof value === "string") target.searchParams.set(key, value);
      }
      begin(target.href);
    }
    window.addEventListener("cp:navigate", start);
    window.addEventListener("pagehide", clear);
    window.addEventListener("popstate", clear);
    document.addEventListener("click", offlineClick, true);
    document.addEventListener("submit", offlineFilters, true);
    return () => {
      clear();
      window.removeEventListener("cp:navigate", start);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("popstate", clear);
      document.removeEventListener("click", offlineClick, true);
      document.removeEventListener("submit", offlineFilters, true);
    };
  }, [pathname, search]);

  if (!notice) return <span role="status" aria-atomic="true" className="sr-only" />;
  const {target, library, failed} = notice;
  const text = failed
    ? (library ? "Couldn’t update results." : "Page hasn’t opened.")
    : (library ? "Updating results…" : `Opening ${destinations[target.pathname] ?? "page"}…`);
  const content = (
    <div className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-teal">
      <span aria-hidden="true">{text}</span>
      {failed && <>
        <a className="inline-flex min-h-11 items-center text-indigo underline" href={target.href}>Try again</a>
        <button type="button" className="min-h-11 text-ink underline" onClick={() => setNotice(null)}>Dismiss</button>
      </>}
    </div>
  );
  return (
    <>
      <span role="status" aria-atomic="true" className="sr-only">{text}</span>
      {library ? createPortal(content, library) : (
        <div className={`absolute top-full right-3 max-w-[calc(100%-1.5rem)] rounded-b-lg border border-ink/15 bg-canvas px-4 py-2 shadow-sm ${failed ? "" : "pointer-events-none"}`}>
          {content}
        </div>
      )}
    </>
  );
}
