"use client";

import {createContext, useState, type Dispatch, type ReactNode, type SetStateAction} from "react";

// Match the header's lg breakpoint, independently of the Tunnel renderer cutoff.
export const tunnelDesktopQuery = "(min-width: 64em)";

export const TunnelMotionContext = createContext<{
  enabled: boolean;
  reduced: boolean | null;
  setReduced: Dispatch<SetStateAction<boolean | null>>;
  setPaused: Dispatch<SetStateAction<boolean>>;
} | null>(null);

export function TunnelMotionProvider({children}: {children: ReactNode}) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState<boolean | null>(null);

  return (
    <TunnelMotionContext.Provider value={{enabled: reduced === false && !paused, reduced, setReduced, setPaused}}>
      {children}
    </TunnelMotionContext.Provider>
  );
}
