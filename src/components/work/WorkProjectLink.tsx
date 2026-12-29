"use client";

import type {ComponentProps} from "react";
import Link from "next/link";

let nextOpening = 0;
let pendingOpening: {href: string; id: string} | undefined;

export function markOpenedWorkDetail(path: string) {
  const opening = pendingOpening;
  pendingOpening = undefined;
  if (opening?.href === path) {
    window.history.replaceState({...window.history.state, workOpenedFrom: opening.id}, "");
  }
}

export function WorkProjectLink({href, ...props}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {href: string}) {
  return (
    <Link
      {...props}
      href={href}
      onNavigate={() => {
        // Pair this Work entry with the specific detail visit it opens.
        pendingOpening = {href, id: `${performance.timeOrigin}:${++nextOpening}`};
        window.history.replaceState({...window.history.state, workReturn: pendingOpening}, "");
      }}
    />
  );
}
