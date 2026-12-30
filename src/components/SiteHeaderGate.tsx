"use client";

import {usePathname} from "next/navigation";

import {SiteHeader, type SiteHeaderProps} from "@/components/SiteHeader";

export function SiteHeaderGate(props: SiteHeaderProps) {
  const pathname = usePathname();

  if (
    pathname === "/studio" ||
    pathname.startsWith("/studio/") ||
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/portal-admin" ||
    pathname.startsWith("/portal-admin/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/invite/") ||
    pathname.startsWith("/reset-password")
  ) {
    return null;
  }

  return <SiteHeader {...props} />;
}
