"use client";

import type {SiteNavigationProps} from "@/sanity/lib/siteSeo";
import {usePathname} from "next/navigation";

import {contactHref} from "@/lib/contact-needs";
import {SiteFooter} from "@/components/SiteFooter";

export function SiteFooterGate(props: SiteNavigationProps) {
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

  return <SiteFooter {...props} contactUrl={pathname === "/contact" ? "#contact-form" : contactHref(pathname)} home={pathname === "/"} />;
}
