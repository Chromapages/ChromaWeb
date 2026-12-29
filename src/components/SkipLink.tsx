"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef} from "react";

import {markOpenedWorkDetail} from "@/components/work/WorkProjectLink";

export function SkipLink() {
  const path = usePathname();
  const lastPath = useRef(path);
  const lastWorkOpening = useRef<string | undefined>(undefined);

  useEffect(() => {
    const previous = lastPath.current;
    lastPath.current = path;
    if (previous === "/work" && path !== previous) markOpenedWorkDetail(path);
    const previousOpening = lastWorkOpening.current;
    lastWorkOpening.current = window.history.state?.workOpenedFrom;
    const workOpener = window.history.state?.workReturn;
    if (previous === path || window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      const main = document.querySelector<HTMLElement>("main#main-content[tabindex]");
      if (!main || main.contains(document.activeElement)) return;

      if (path === "/work" && workOpener?.href === previous && workOpener.id === previousOpening) {
        const card = Array.from(main.querySelectorAll<HTMLAnchorElement>('section[aria-labelledby="work-projects"] a[href]'))
          .find((anchor) => anchor.getAttribute("href") === previous);
        if (card) {
          const bounds = card.getBoundingClientRect();
          const headerBottom = document.querySelector("body > header")?.getBoundingClientRect().bottom ?? 0;
          if (bounds.bottom <= headerBottom || bounds.top >= window.innerHeight) {
            card.scrollIntoView({block: "nearest", behavior: "instant"});
          }
          card.focus({preventScroll: true});
          return;
        }
      }

      const link = path === "/" && previous.startsWith("/services/")
        ? Array.from(main.querySelectorAll<HTMLAnchorElement>("#services a")).find((a) => {
            if (a.pathname !== previous) return false;
            const box = a.getBoundingClientRect();
            return box.height > 0 && box.top >= 72 && box.bottom <= window.innerHeight - 140;
          })
        : undefined;
      (link || main).focus({preventScroll: true});
    });
    return () => cancelAnimationFrame(frame);
  }, [path]);

  return (
    <a className="skip-link" href="#main-content" onClick={(event) => {
      const main = document.getElementById("main-content");
      if (!main || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      // Skip is a focus move. Leave the router's current history entry intact.
      event.preventDefault();
      main.focus({preventScroll: true});
      main.scrollIntoView({block: "start"});
    }}>
      Skip to main content
    </a>
  );
}
