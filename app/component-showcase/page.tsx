import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import ComponentGallery from './component-gallery'

export const metadata: Metadata = {
  title: 'Component showcase',
  robots: { index: false, follow: false },
}

export default async function ComponentShowcasePage() {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.CHROMA_COMPONENT_SHOWCASE !== '1'
  ) {
    notFound()
  }

  const host = (await headers()).get('host') ?? ''
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?$/i.test(host)) {
    notFound()
  }

  return <ComponentGallery />
}
