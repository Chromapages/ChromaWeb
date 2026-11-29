'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
} from 'react'
import styles from './work-project-deck.module.css'

export type WorkDeckProject = {
  title: string
  caption: string
  href: string
  image: { src: string; alt: string }
}

const wideMotion =
  '(min-width: 48rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)'
const canStack = () => window.matchMedia(wideMotion).matches
const staticOnServer = () => false

function subscribe(notify: () => void) {
  const media = window.matchMedia(wideMotion)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

// Derived from Aakash Mehra's supplied Project Deck: one spring deals the cards.
function arrival(index: number, progress: number) {
  if (index === 0) return 1
  const elapsed = Math.max(0, Math.min(1, (progress - index + 1) / 0.72))
  return 1 - (1 - elapsed) ** 3
}

function ProjectSlide({
  project,
  index,
  count,
  progress,
  stacked,
  sample,
}: {
  project: WorkDeckProject
  index: number
  count: number
  progress: MotionValue<number>
  stacked: boolean
  sample: boolean
}) {
  const entered = useTransform(progress, (value) =>
    arrival(index, value * (count - 1))
  )
  const depth = useTransform(progress, (value) => {
    let covered = 0
    for (let next = index + 1; next < Math.min(count, index + 4); next++) {
      covered += arrival(next, value * (count - 1))
    }
    return covered
  })
  const y = useTransform(
    () => `${(1 - entered.get()) * 106 - depth.get() * 4}svh`
  )
  const rotateX = useTransform(
    () => -(1 - entered.get()) * 28 + depth.get() * 4
  )
  const scale = useTransform(
    () => 0.92 + entered.get() * 0.08 - depth.get() * 0.045
  )
  const filter = useTransform(
    () =>
      `blur(${((1 - entered.get()) ** 2 * 9 + depth.get() * 0.65).toFixed(2)}px)`
  )
  const dim = useTransform(depth, (value) => value * 0.12)
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <motion.li
      className={styles.card}
      style={
        stacked
          ? { y, rotateX, scale, filter }
          : { y: 0, rotateX: 0, scale: 1, filter: 'none' }
      }
    >
      <div className={styles.art}>
        {imageFailed ? (
          <p className={styles.mediaStatus}>Project image unavailable</p>
        ) : (
          <Image
            src={project.image.src}
            alt={project.image.alt}
            width={1600}
            height={900}
            sizes="(min-width: 768px) min(90vw, 74rem, 132svh), calc(100vw - 40px)"
            unoptimized={sample || undefined}
            onError={() => setImageFailed(true)}
          />
        )}
        {stacked && (
          <motion.span
            aria-hidden="true"
            className={styles.shade}
            style={{ opacity: dim }}
          />
        )}
        <Link
          href={project.href}
          prefetch={false}
          className={styles.badge}
          aria-label={`${sample ? 'Visit reference site' : 'View case study'}: ${project.title}`}
        >
          <span>
            <strong>{project.title}</strong>
            <span>{project.caption}</span>
          </span>
          <span className={styles.arrow}>
            <ArrowUpRight aria-hidden size={21} />
          </span>
        </Link>
      </div>
    </motion.li>
  )
}

export default function WorkProjectDeck({
  projects,
  sample = false,
}: {
  projects: readonly WorkDeckProject[]
  sample?: boolean
}) {
  const track = useRef<HTMLDivElement>(null)
  const jumpTo = useRef<HTMLElement>(null)
  const [keyboardList, setKeyboardList] = useState(false)
  const stacked =
    useSyncExternalStore(subscribe, canStack, staticOnServer) &&
    projects.length > 1 &&
    !keyboardList
  const { scrollYProgress } = useScroll({
    target: track,
    offset: ['start start', 'end end'],
  })
  const progress = useSpring(scrollYProgress, {
    stiffness: 380,
    damping: 48,
    mass: 0.35,
  })

  function showFocusedLink(event: FocusEvent<HTMLOListElement>) {
    if (stacked && event.target.matches('a:focus-visible')) {
      jumpTo.current = event.target
      setKeyboardList(true)
    }
  }

  useLayoutEffect(() => {
    if (!keyboardList || !jumpTo.current) return
    jumpTo.current.scrollIntoView({ block: 'center', behavior: 'instant' })
    jumpTo.current = null
  }, [keyboardList])

  return (
    <div className={styles.deck} data-stacked={stacked || undefined}>
      <div
        ref={track}
        className={styles.track}
        style={{ '--card-count': projects.length } as CSSProperties}
      >
        <ol
          role="list"
          className={`cp-container ${styles.stage}`}
          onFocusCapture={showFocusedLink}
        >
          {projects.map((project, index) => (
            <ProjectSlide
              key={project.href}
              project={project}
              index={index}
              count={projects.length}
              progress={progress}
              stacked={stacked}
              sample={sample}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}
