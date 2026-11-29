'use client'

import { useRef } from 'react'
import { useInView } from 'motion/react'
import {
  ArrowRight,
  Check,
  FileText,
  Globe,
  LayoutTemplate,
  MousePointer2,
  RefreshCw,
} from 'lucide-react'
import Button from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// Adapted from Cue Foundations' supplied MotionFlow Feature Grid (cue187).
type Feature = {
  slug: string
  label: string
  summary: string
  outcomes: readonly string[]
}

export default function MotionFlowFeatures({
  items,
}: {
  items: readonly Feature[]
}) {
  const section = useRef<HTMLElement>(null)
  const entered = useInView(section, { once: true, amount: 0.15 })

  return (
    <section
      ref={section}
      id="services"
      aria-labelledby="services-title"
      className="cp-section mff-section"
      data-entered={entered || undefined}
    >
      <style>{css}</style>
      <div className="cp-container">
        <div className="mff-header">
          <div className="mff-heading">
            <Badge variant="secondary" className="mb-4 flex">
              How we can help
            </Badge>
            <h2 id="services-title" className="mff-title">
              <span className="mff-line-wrapper">
                <span className="mff-line-text">Start with what your </span>
              </span>
              <span className="mff-line-wrapper">
                <span className="mff-line-text">website needs to do.</span>
              </span>
            </h2>
          </div>
          <div className="mff-header-content">
            <p className="mff-desc">
              Make your services easier to understand, bring your presentation
              up to date, and give visitors a clear way to get in touch.
            </p>
            <Button
              href="/services"
              analyticsLabel="View all services"
              analyticsLocation="homepage-services"
              className="mff-cta rounded-full px-6"
            >
              View all 5 services
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>

        <ul role="list" className="mff-grid">
          {items.map((item) => (
            <li key={item.slug} className="mff-card">
              <div className="mff-card-header">
                <h3 className="mff-card-title">{item.label}</h3>
                <p className="mff-card-desc">{item.summary}</p>
              </div>
              <div className="mff-card-visual" aria-hidden="true">
                {item.slug === 'marketing-websites' && <WebsitePreview />}
                {item.slug === 'landing-pages' && <LandingPreview />}
                {item.slug === 'ongoing-support' && <SupportPreview />}
              </div>
              <p className="mff-example-label">Illustrative preview</p>
              <div className="mff-card-footer">
                <ul className="mff-checks">
                  {item.outcomes.slice(0, 2).map((outcome) => (
                    <li key={outcome} className="mff-check">
                      <Check size={15} aria-hidden="true" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  href={`/services/${item.slug}`}
                  variant="tertiary"
                  analyticsLabel={`Explore service: ${item.label}`}
                  analyticsLocation="homepage-services"
                  className="mff-service-link"
                >
                  Explore service<span className="sr-only">: {item.label}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function WebsitePreview() {
  return (
    <>
      <div className="mff-c1-mock">
        <div className="mff-browser-dots">
          <i />
          <i />
          <i />
        </div>
        <div className="mff-mock-title">Your business, clearly.</div>
        <div className="mff-mock-desc">Services. Story. Next step.</div>
        <div className="mff-mock-boxes">
          <div className="mff-mock-box" />
          <div className="mff-mock-box" />
        </div>
      </div>
      <div className="mff-progress-pill">
        <div className="mff-progress-info">
          <span>Building your website</span>
          <span className="mff-progress-percent" />
        </div>
        <div className="mff-progress-track">
          <div className="mff-progress-fill">
            <div className="mff-progress-thumb" />
          </div>
          <div className="mff-progress-dots">
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    </>
  )
}

function LandingPreview() {
  return (
    <div className="mff-c2-wrap">
      <div className="mff-social-pills">
        <Badge variant="outline" className="mff-s-pill">
          <Globe data-icon="inline-start" />
          Campaign
        </Badge>
        <Badge variant="outline" className="mff-s-pill">
          <LayoutTemplate data-icon="inline-start" />
          Offer
        </Badge>
        <Badge variant="outline" className="mff-s-pill">
          <MousePointer2 data-icon="inline-start" />
          Action
        </Badge>
      </div>
      <div className="mff-crm">
        <div className="mff-crm-header">
          <div className="mff-crm-user">
            <span className="mff-crm-avatar">
              <FileText size={16} />
            </span>
            <span className="mff-crm-username">Your next campaign</span>
          </div>
          <span className="mff-crm-dots">···</span>
        </div>
        <p className="mff-crm-sub">One offer. One clear next step.</p>
        <div className="mff-crm-stats">
          <div className="mff-rate">
            <span className="mff-rate-value">01</span>
            <span className="mff-rate-label">focused action</span>
          </div>
          <div className="mff-bars">
            <div className="mff-bar" style={{ height: '40%' }} />
            <div
              className="mff-bar mff-bar-active"
              style={{ height: '100%' }}
            />
            <div className="mff-bar" style={{ height: '60%' }} />
            <div className="mff-bar" style={{ height: '45%' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

function SupportPreview() {
  return (
    <div className="mff-c3-wrap">
      <div className="mff-camp mff-offset-left">
        <span className="mff-camp-icon">
          <FileText size={16} />
        </span>
        <div className="mff-camp-text">
          <span>Content update</span>
          <small>Keep information current</small>
        </div>
        <Check size={15} className="mff-camp-status" />
      </div>
      <div className="mff-camp mff-highlight">
        <RefreshCw size={16} />
        <span>Keep improving</span>
        <small>After launch</small>
      </div>
      <div className="mff-camp mff-offset-right">
        <span className="mff-camp-icon mff-teal">
          <Check size={16} />
        </span>
        <div className="mff-camp-text">
          <span>Website refinement</span>
          <small>Review. Adjust. Improve.</small>
        </div>
        <Check size={15} className="mff-camp-status" />
      </div>
    </div>
  )
}

const css = `
@property --mff-progress {
  syntax: '<integer>';
  inherits: true;
  initial-value: 60;
}
.mff-section { border-top: 1px solid var(--color-outline); background: var(--color-surface-lowest); color: var(--color-ink); font-family: var(--font-inter), ui-sans-serif, system-ui, sans-serif; }
.mff-section *, .mff-section *::before, .mff-section *::after { box-sizing: border-box; }
.mff-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 48px; margin-bottom: 40px; }
.mff-heading { flex: 1.3; min-width: 0; }
.mff-title { margin: 0; font-family: var(--font-montserrat), ui-sans-serif, system-ui, sans-serif; font-size: clamp(2rem, 3.4vw, 3rem); font-weight: 600; line-height: 1.12; letter-spacing: -.04em; }
.mff-line-wrapper { display: block; overflow: hidden; padding-bottom: 6px; margin-bottom: -6px; }
.mff-line-text { display: block; }
.mff-header-content { flex: 1; max-width: 380px; display: flex; flex-direction: column; align-items: flex-start; gap: 20px; padding-top: 30px; }
.mff-desc { margin: 0; color: var(--color-muted); font-size: 16px; line-height: 1.6; }
.mff-section .mff-cta { border-radius: 999px; }
.mff-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: stretch; gap: 24px; list-style: none; margin: 0; padding: 0; }
.mff-card { min-width: 0; display: flex; flex-direction: column; position: relative; overflow: hidden; border-radius: 24px; padding: 28px 24px 20px; background: var(--color-surface-container-low); }
.mff-card-header { min-height: 142px; position: relative; z-index: 2; }
.mff-card-title { margin: 0; color: var(--color-ink); font-family: var(--font-montserrat), ui-sans-serif, system-ui, sans-serif; font-size: 22px; font-weight: 600; line-height: 1.3; letter-spacing: -.025em; }
.mff-card-desc { margin: 14px 0 0; color: var(--color-muted); font-size: 15px; line-height: 1.55; }
.mff-card-visual { min-height: 252px; position: relative; display: flex; justify-content: center; align-items: center; z-index: 1; }
.mff-example-label { text-align: center; margin: 4px 0 22px; color: var(--color-muted); font-size: 11px; }
.mff-card-footer { margin-top: auto; position: relative; z-index: 2; }
.mff-checks { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.mff-check { display: flex; align-items: flex-start; gap: 10px; color: var(--color-muted); font-size: 14px; line-height: 1.45; }
.mff-check svg { flex-shrink: 0; color: var(--color-primary); margin-top: 3px; stroke-width: 2.5; }
.mff-section .mff-service-link { display: flex; width: fit-content; margin-top: 16px; padding-left: 0; padding-right: 0; }
.mff-c1-mock { position: absolute; top: 18px; width: 210px; height: 210px; background: var(--color-surface-lowest); border-radius: 16px; box-shadow: 0 20px 40px rgb(15 17 21 / .04); padding: 20px; opacity: .6; filter: blur(1.5px); display: flex; flex-direction: column; gap: 12px; transform: scale(.95); }
.mff-browser-dots { display: flex; gap: 4px; }
.mff-browser-dots i { width: 4px; height: 4px; border-radius: 50%; background: var(--color-outline); }
.mff-mock-title { font-size: 14px; font-weight: 600; text-align: center; }
.mff-mock-desc { font-size: 11px; color: var(--color-muted); text-align: center; }
.mff-mock-boxes { display: flex; gap: 8px; margin-top: 8px; }
.mff-mock-box { flex: 1; height: 72px; background: var(--color-indigo-wash); border-radius: 8px; }
.mff-mock-box + .mff-mock-box { background: var(--color-surface-container); }
.mff-progress-pill { --mff-progress: 60; counter-reset: mff-percent var(--mff-progress); position: relative; background: var(--color-surface-lowest); border-radius: 16px; padding: 20px; width: 100%; box-shadow: 0 16px 40px rgb(15 17 21 / .08); z-index: 3; }
.mff-progress-info { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; font-weight: 500; margin-bottom: 16px; }
.mff-progress-percent { color: var(--color-muted); font-variant-numeric: tabular-nums; }
.mff-progress-percent::after { content: counter(mff-percent) '%'; }
.mff-progress-track { background: var(--color-indigo-wash); height: 16px; border-radius: 8px; position: relative; }
.mff-progress-fill { background: linear-gradient(90deg, var(--color-primary), var(--color-accent)); height: 100%; border-radius: 8px; width: calc(var(--mff-progress) * 1%); position: relative; }
.mff-progress-thumb { width: 10px; height: 10px; background: var(--color-surface-lowest); border-radius: 50%; position: absolute; right: 3px; top: 3px; box-shadow: 0 2px 4px rgb(15 17 21 / .2); }
.mff-progress-dots { position: absolute; top: 6px; right: 12px; display: flex; gap: 4px; }
.mff-progress-dots i { width: 4px; height: 4px; background: var(--color-control); border-radius: 50%; }
.mff-c2-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 20px; }
.mff-social-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.mff-s-pill { height: auto; border-color: transparent; background: var(--color-surface-lowest); padding: 7px 9px; border-radius: 20px; font-size: 11px; font-weight: 500; display: flex; align-items: center; gap: 5px; box-shadow: 0 4px 12px rgb(15 17 21 / .03); }
.mff-s-pill svg { color: var(--color-primary); }
.mff-crm { width: 100%; background: var(--color-surface-lowest); border-radius: 16px; padding: 22px; box-shadow: 0 16px 40px rgb(15 17 21 / .06); }
.mff-crm-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.mff-crm-user { display: flex; align-items: center; gap: 10px; }
.mff-crm-avatar { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; background: var(--color-indigo-wash); color: var(--color-primary); flex-shrink: 0; }
.mff-crm-username { font-size: 13px; font-weight: 500; }
.mff-crm-dots { color: var(--color-muted); letter-spacing: 2px; }
.mff-crm-sub { margin: 0 0 22px 38px; font-size: 11px; color: var(--color-muted); }
.mff-crm-stats { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
.mff-rate { display: flex; flex-direction: column; }
.mff-rate-value { font-size: 32px; font-weight: 600; letter-spacing: -.03em; line-height: 1; margin-bottom: 5px; }
.mff-rate-label { font-size: 11px; color: var(--color-muted); }
.mff-bars { display: flex; align-items: flex-end; gap: 8px; height: 48px; }
.mff-bar { width: 14px; background: var(--color-indigo-wash); border-radius: 7px; transform-origin: bottom; }
.mff-bar-active { background: var(--color-primary); }
.mff-c3-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%; }
.mff-camp { display: flex; align-items: center; gap: 10px; padding: 14px; border-radius: 12px; box-shadow: 0 12px 24px rgb(15 17 21 / .05); background: var(--color-surface-lowest); width: 94%; position: relative; }
.mff-offset-left { left: -4%; }
.mff-offset-right { left: 4%; }
.mff-camp-icon { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; background: var(--color-indigo-wash); color: var(--color-primary); flex-shrink: 0; }
.mff-teal { color: var(--color-accent); background: var(--color-surface-container-low); }
.mff-camp-text { display: flex; flex-direction: column; gap: 3px; }
.mff-camp-text span { font-size: 12px; font-weight: 500; }
.mff-camp-text small { font-size: 10px; color: var(--color-muted); }
.mff-camp-status { margin-left: auto; color: var(--color-accent); flex-shrink: 0; }
.mff-highlight { background: var(--color-primary); color: var(--color-on-primary); justify-content: center; flex-wrap: wrap; gap: 8px; padding: 16px 12px; }
.mff-highlight span { font-size: 13px; font-weight: 600; }
.mff-highlight small { font-size: 11px; }
@keyframes mffMaskUp { from { transform: translateY(110%) rotate(2deg); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes mffFadeUp { from { transform: translateY(24px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes mffProgress { from { --mff-progress: 0; } to { --mff-progress: 60; } }
@keyframes mffBars { from { transform: scaleY(.15); } to { transform: scaleY(1); } }
@keyframes mffPulse { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-accent-bright) 35%, transparent); } to { box-shadow: 0 0 0 8px transparent; } }
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .mff-section[data-entered] .mff-line-text { animation: mffMaskUp 1.2s cubic-bezier(.16, 1, .3, 1) backwards; transform-origin: left bottom; }
  .mff-section[data-entered] .mff-line-wrapper + .mff-line-wrapper .mff-line-text { animation-delay: .15s; }
  .mff-section[data-entered] :is(.mff-desc, .mff-cta, .mff-card) { animation: mffFadeUp 1.1s cubic-bezier(.22, 1, .36, 1) backwards; }
  .mff-section[data-entered] .mff-desc { animation-delay: .3s; }
  .mff-section[data-entered] .mff-cta { animation-delay: .4s; }
  .mff-section[data-entered] .mff-card:nth-child(1) { animation-delay: .5s; }
  .mff-section[data-entered] .mff-card:nth-child(2) { animation-delay: .6s; }
  .mff-section[data-entered] .mff-card:nth-child(3) { animation-delay: .7s; }
  .mff-section[data-entered] .mff-progress-pill { animation: mffProgress 1.5s 1.2s cubic-bezier(.22, 1, .36, 1) backwards; }
  .mff-section[data-entered] .mff-progress-thumb { animation: mffPulse 1.5s 1.2s 2; }
  .mff-section[data-entered] .mff-bar { animation: mffBars 1.2s 1.3s cubic-bezier(.22, 1, .36, 1) backwards; }
  .mff-section[data-entered] .mff-camp { animation: mffFadeUp 1s 1.4s cubic-bezier(.22, 1, .36, 1) backwards; }
  .mff-section[data-entered] .mff-camp:nth-child(2) { animation-delay: 1.6s; }
  .mff-section[data-entered] .mff-camp:nth-child(3) { animation-delay: 1.8s; }
}
@media (max-width: 1023px) {
  .mff-header { flex-direction: column; gap: 24px; }
  .mff-header-content { max-width: 540px; padding-top: 0; }
  .mff-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mff-card:last-child { grid-column: 1 / -1; }
  .mff-card:last-child .mff-c3-wrap { max-width: 380px; }
}
@media (max-width: 639px) {
  .mff-header { margin-bottom: 28px; }
  .mff-grid { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .mff-card:last-child { grid-column: auto; }
  .mff-card { padding: 24px 20px 16px; border-radius: 20px; }
  .mff-card-header { min-height: 0; }
  .mff-card-title { font-size: 21px; }
  .mff-card-visual { margin-top: 12px; min-height: 252px; }
  .mff-offset-left, .mff-offset-right { left: 0; width: 100%; }
  .mff-progress-pill { padding: 18px 16px; }
}
@media (forced-colors: active) {
  .mff-card, .mff-crm, .mff-progress-pill, .mff-camp { border: 1px solid CanvasText; }
  .mff-progress-fill, .mff-bar-active { background: Highlight; }
}
`
