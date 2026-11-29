import Link from 'next/link'

const footerLinks = [
  { href: '/services', label: 'Services' },
  { href: '/work', label: 'Work' },
  { href: '/process', label: 'Process' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy-policy', label: 'Privacy policy' },
]

export default function Footer() {
  return (
    <footer className="cp-dark border-outline-dark border-t py-12">
      <div className="cp-container flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <Link
          href="/"
          aria-label="Chromapages"
          className="font-display inline-flex min-h-11 max-w-full items-center text-xl font-bold"
        >
          <span className="min-w-0 wrap-anywhere">
            Chroma
            <wbr />
            pages
          </span>
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {footerLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              prefetch={href === '/contact' ? false : undefined}
              className="cp-text-link text-sm"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
