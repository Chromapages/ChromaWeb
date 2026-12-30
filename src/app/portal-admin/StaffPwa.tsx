"use client";

import {useEffect} from "react";

export function StaffPwa() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/portal-admin/service-worker.js", {scope: "/portal-admin"}).catch(() => {
        // Staff can use the portal when a browser blocks service workers.
      });
    }

    const hideWorkspace = () => {
      if (document.querySelector(".staff-workspace")) document.documentElement.dataset.staffPageHidden = "true";
    };
    const restoreWorkspace = (event: PageTransitionEvent) => {
      if (event.persisted && document.documentElement.dataset.staffPageHidden) window.location.reload();
      else delete document.documentElement.dataset.staffPageHidden;
    };
    window.addEventListener("pagehide", hideWorkspace);
    window.addEventListener("pageshow", restoreWorkspace);
    return () => {
      delete document.documentElement.dataset.staffPageHidden;
      window.removeEventListener("pagehide", hideWorkspace);
      window.removeEventListener("pageshow", restoreWorkspace);
    };
  }, []);

  return null;
}

export function StaffInstall() {
  return (
    <details className="staff-install">
      <summary>Add to Home Screen</summary>
      <p>On iPhone or iPad, open the Share menu in Safari and choose <strong>Add to Home Screen</strong>.</p>
      <p>On Android, open the Chrome menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
    </details>
  );
}
