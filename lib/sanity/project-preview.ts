import type { CaseStudy } from '@/types/sanity'
import { urlFor } from '@/lib/sanity/image'

export function projectPreview({ mainImage }: CaseStudy) {
  const alt = typeof mainImage?.alt === 'string' ? mainImage.alt.trim() : ''
  if (!mainImage?.asset?._ref || !alt) return

  try {
    const src = urlFor({
      asset: mainImage.asset,
      crop: mainImage.crop ?? undefined,
      hotspot: mainImage.hotspot ?? undefined,
    }).width(1600).height(900).url()
    return { src, alt }
  } catch {
    // Keep approved projects in the text listing when no usable screenshot is available.
  }
}
