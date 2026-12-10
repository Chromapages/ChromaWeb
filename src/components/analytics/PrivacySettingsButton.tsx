"use client";

import {privacySettingsEvent} from "@/lib/analytics";

export function PrivacySettingsButton() {
  return (
    <button aria-haspopup="dialog" className="hover:text-canvas/80 focus-visible:outline-2 focus-visible:outline-teal" onClick={(event) => window.dispatchEvent(new CustomEvent(privacySettingsEvent, {detail: event.currentTarget}))} type="button">
      Privacy settings
    </button>
  );
}
