import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/global/header'
import SyntraHero from '@/components/ui/syntra-hero'

export const metadata: Metadata = {
  title: 'Syntra component demo',
  description: 'Chromapages hero copy and brand colors in the interactive Syntra layout.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/syntra-demo' },
}

export default function Demo() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <SyntraHero />
      <section id="integration" aria-labelledby="integration-title" className="cp-container cp-section scroll-mt-28">
        <p className="mb-4 text-sm text-muted">Chromapages component preview · Uses the same navbar and hero as the marketing site.</p>
        <h2 id="integration-title" className="cp-heading-2">Integration guide</h2>
        <p className="mt-6 max-w-2xl">Import the client component into a Next.js page. It includes its own scoped styles and uses the project’s existing Tailwind CSS 4 setup.</p>
        <pre className="mt-6 overflow-x-auto rounded-panel border border-outline bg-surface-lowest p-5 text-sm"><code>{`import SyntraHero from '@/components/ui/syntra-hero'\n\nexport default function Demo() {\n  return <SyntraHero />\n}`}</code></pre>
        <ul className="mt-6 max-w-2xl list-disc space-y-2 pl-5">
          <li>Hover over the core to reveal five layers. Touch and keyboard users can activate the core button; Escape collapses it.</li>
          <li>Reduced motion disables decorative animation and hover activation; clicking or pressing Enter still reveals the layers.</li>
          <li>Dependencies: motion and lucide-react. The cn utility comes from @/lib/utils.</li>
          <li>Onest is served locally from /fonts/onest under the included SIL Open Font License. No external font request or CSP change is required.</li>
          <li>Use one hero per page. The header uses the site’s navigation and wordmark; hero copy and action labels are configured in the demo component.</li>
        </ul>
        <Link href="/" className="cp-text-link mt-8">Return to Chromapages</Link>
      </section>
      </main>
    </>
  )
}
