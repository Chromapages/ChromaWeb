'use client'

import { ArrowRight, Menu, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import Button from '@/components/ui/button'
import FlipLabel from '@/components/ui/flip-label'
import { cn } from '@/lib/utils'
import { navigation as staticNavigation, site } from '@/lib/site'
import styles from './header.module.css'

const inquiryHover = 'Tell us what you need'

type HeaderProps = {
  items?: typeof staticNavigation
}

export default function Header({ items = staticNavigation }: HeaderProps) {
  const pathname = usePathname()
  const menu = useRef<HTMLDetailsElement>(null)
  const links = items.filter((item) => item.href !== site.bookingHref)

  const closeMenu = (restoreFocus = false) => {
    const disclosure = menu.current
    if (!disclosure?.open) return
    if (restoreFocus) disclosure.querySelector('summary')?.focus()
    disclosure.open = false
  }

  function navigationLinks(mobile = false) {
    return links.map(({ href, label }) => {
      const current = pathname === href
      const active = current || pathname.startsWith(`${href}/`)

      return (
        <li key={href}>
          <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            onNavigate={mobile ? () => closeMenu() : undefined}
            className={cn(
              'rounded-functional text-ink hover:text-accent focus-visible:text-accent flex min-h-11 min-w-11 items-center px-1 text-base underline-offset-4',
              active && 'text-primary underline'
            )}
          >
            {label}
          </Link>
        </li>
      )
    })
  }

  return (
    <header className={styles.header}>
      <nav
        aria-label="Primary"
        className={cn(
          styles.frame,
          'cp-container font-body relative flex items-center justify-between gap-4'
        )}
      >
        <Link
          href="/"
          aria-label="Chromapages home"
          className="font-display text-primary inline-flex min-h-11 min-w-0 items-center text-2xl font-bold tracking-tight"
        >
          <span className="min-w-0 wrap-anywhere">
            <span className="text-accent">Chroma</span>
            <wbr />
            pages
          </span>
        </Link>

        <ul
          className={cn(
            styles.desktopLinks,
            'hidden flex-wrap items-center justify-center gap-x-6 lg:flex xl:gap-x-9'
          )}
        >
          {navigationLinks()}
        </ul>

        <div className="flex shrink-0 items-center gap-4">
          <Button
            href={site.bookingHref}
            prefetch={false}
            analyticsLabel={site.bookingLabel}
            analyticsLocation="header"
            aria-current={pathname === site.bookingHref ? 'page' : undefined}
            aria-label={`${site.bookingLabel} — ${inquiryHover}`}
            className={cn(
              styles.inquiry,
              'n3-flip hidden h-13 px-6 text-base sm:inline-flex'
            )}
          >
            <FlipLabel
              className="font-display gap-2"
              back={
                <>
                  {inquiryHover}
                  <ArrowRight className="size-4" aria-hidden />
                </>
              }
            >
              {site.bookingLabel}
              <ArrowRight className="size-4" aria-hidden />
            </FlipLabel>
          </Button>

          <details
            ref={menu}
            className={cn(styles.disclosure, 'lg:hidden')}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                closeMenu()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.preventDefault()
                closeMenu(true)
              }
            }}
          >
            <summary
              aria-label="Menu"
              className="rounded-functional text-ink grid size-[44px] cursor-pointer list-none place-items-center"
            >
              <Menu
                className={cn(styles.menuIcon, 'size-[20px]')}
                strokeWidth={1.6}
                aria-hidden
              />
              <X
                className={cn(styles.closeIcon, 'size-[20px]')}
                strokeWidth={1.6}
                aria-hidden
              />
            </summary>
            <ul
              className={cn(
                styles.menu,
                styles.frame,
                'border-outline bg-bg absolute inset-x-0 top-full border-b py-3'
              )}
            >
              {navigationLinks(true)}
              <li className="pt-2 sm:hidden">
                <Button
                  href={site.bookingHref}
                  prefetch={false}
                  analyticsLabel={site.bookingLabel}
                  analyticsLocation="mobile-menu"
                  aria-current={
                    pathname === site.bookingHref ? 'page' : undefined
                  }
                  onClick={(event) => {
                    if (
                      event.button === 0 &&
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.shiftKey &&
                      !event.altKey
                    ) {
                      closeMenu()
                    }
                  }}
                >
                  {site.bookingLabel}
                </Button>
              </li>
            </ul>
          </details>
        </div>
      </nav>
    </header>
  )
}
