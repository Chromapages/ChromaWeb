"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef} from "react";

export function SkipLink() {
  const path = usePathname();
  const lastPath = useRef(path);
  useEffect(() => {
    const previous = lastPath.current;
    lastPath.current = path;
    if (previous === path || window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      const main = document.querySelector<HTMLElement>("main#main-content[tabindex]");
      if (!main || main.contains(document.activeElement)) return;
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
