"use client";

import {useEffect, type ComponentProps} from "react";
import Link from "next/link";

export function ServicesDetailLink({id, href, ...props}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "id"> & {href: string; id: string}) {
  return (
    <Link
      {...props}
      href={href}
      id={id}
      onNavigate={() => {
        window.history.replaceState({
          ...window.history.state,
          servicesReturnLink: {id, href},
        }, "");
      }}
    />
  );
}

export function ServicesReturnFocus() {
  useEffect(() => {
    let frame = 0;

    function restore() {
      cancelAnimationFrame(frame);
      if (window.location.pathname !== "/services") return;
      const saved = window.history.state?.servicesReturnLink;
      if (!saved) return;

      frame = requestAnimationFrame(() => {
        const link = document.getElementById(saved.id);
        if (!(link instanceof HTMLAnchorElement) || link.getAttribute("href") !== saved.href) return;
        const active = document.activeElement;
        if (active && active !== document.body && active.id !== "main-content" && active !== link) return;
        link.focus({preventScroll: true});
        const box = link.getBoundingClientRect();
        const clearance = (document.querySelector("header")?.offsetHeight ?? 0) + 8;
        if (box.top < clearance || box.bottom > window.innerHeight) {
          link.scrollIntoView({block: "nearest", behavior: "instant"});
        }
      });
    }

    restore();
    window.addEventListener("pageshow", restore);
    window.addEventListener("popstate", restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  return null;
}
