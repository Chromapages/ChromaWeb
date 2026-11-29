'use client'

import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Headphones,
  Laptop,
  MessageSquare,
} from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import Button from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { trackEvent } from '@/lib/analytics/events'
import {
  intakeResponseSchema,
  type RequestFormValues,
} from '@/lib/validation/request'
import { intakeRequestTypes, type IntakeRequestType } from '@/types/intake'
import { inquiryTypes } from './inquiry-types'
import RequestForm, {
  type InquiryDraft,
  type InquiryFailure,
} from './request-form'

type PerType<T> = Partial<Record<IntakeRequestType, T>>
type Attempt = Readonly<{
  key: string
  submittedType: IntakeRequestType
  body: string
}>
type Receipt = Readonly<{
  submittedType: IntakeRequestType
  reference: string
  bookingToken?: string
}>

const icons = { prospect: Laptop, client: Headphones, question: MessageSquare }
const steps = [
  ['Choose a request type', 'Pick the option that fits what you need.'],
  ['Share a few details', 'Complete the form for your request.'],
  [
    'Keep your reference',
    'You’ll see a reference once your request is received.',
  ],
]
const headingClass = 'cp-heading-1 scroll-mt-24 text-balance max-sm:text-[2rem]'
const paperClass =
  'rounded-structural border border-outline bg-surface-lowest p-5 sm:p-8'
const analytics = {
  location: 'request-form',
  pagePath: '/contact',
  pageType: 'request',
}

function inPlace(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return false
  }
  event.preventDefault()
  return true
}

export default function InquiryGateway({ bookingUrl }: { bookingUrl: string }) {
  const types = useSearchParams().getAll('type')
  const requestType =
    types.length === 1
      ? intakeRequestTypes.find((type) => type === types[0])
      : undefined
  const [sending, setSending] = useState<IntakeRequestType>()
  const [failures, setFailures] = useState<PerType<InquiryFailure>>({})
  const [receipts, setReceipts] = useState<PerType<Receipt>>({})
  const drafts = useRef<PerType<InquiryDraft>>({})
  const attempts = useRef<PerType<Attempt>>({})
  const locked = useRef(false)
  const started = useRef(false)
  const entryOwner = useRef<string>(null)
  const returning = useRef(false)
  const resetFocus = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const choiceLinks = useRef<PerType<HTMLAnchorElement | null>>({})
  const previousType = useRef(requestType)
  const receipt = requestType ? receipts[requestType] : undefined

  useEffect(() => {
    const previous = previousType.current
    previousType.current = requestType
    if (requestType !== previous || receipt) {
      const previousChoice =
        !requestType &&
        previous &&
        entryOwner.current &&
        !resetFocus.current &&
        choiceLinks.current[previous]
      ;(previousChoice || heading.current)?.focus()
    }
    if (requestType !== previous) {
      returning.current = false
      resetFocus.current = false
    }
  }, [requestType, receipt])

  const getDraft = useCallback(
    (type: IntakeRequestType) => drafts.current[type],
    []
  )
  const saveDraft = useCallback(
    (type: IntakeRequestType, draft: InquiryDraft) => {
      drafts.current[type] = draft
    },
    []
  )

  function goToChoices() {
    if (returning.current) return
    returning.current = true
    if (
      entryOwner.current &&
      window.history.state?.inquiryGateway === entryOwner.current
    ) {
      window.history.back()
    } else {
      window.history.replaceState(null, '', '/contact')
    }
  }

  async function runExclusive(action: () => Promise<void>) {
    if (locked.current) return
    locked.current = true
    try {
      await action()
    } finally {
      locked.current = false
      setSending(undefined)
    }
  }

  async function dispatch(attempt: Attempt) {
    const { submittedType, key, body } = attempt
    setSending(submittedType)
    let failure: InquiryFailure = 'unconfirmed'
    try {
      const response = await fetch('/api/intake/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
        body,
        signal: AbortSignal.timeout(15_000),
      })
      if (response.status === 400 || response.status === 413) {
        failure = 'rejected'
        delete attempts.current[submittedType]
      } else if (response.status === 409) {
        failure = 'conflict'
      } else if (response.status === 200) {
        const accepted = intakeResponseSchema.safeParse(await response.json())
        if (accepted.success) {
          delete attempts.current[submittedType]
          delete drafts.current[submittedType]
          setFailures((current) => ({ ...current, [submittedType]: undefined }))
          setReceipts((current) => ({
            ...current,
            [submittedType]: { ...accepted.data, submittedType },
          }))
          trackEvent({ name: 'form_submit', ...analytics })
          return
        }
      }
    } catch {
      // The server may have committed before the browser lost the response.
    }
    setFailures((current) => ({ ...current, [submittedType]: failure }))
  }

  async function send(values: RequestFormValues) {
    const {
      requestType: submittedType,
      name,
      email,
      company,
      message,
      honeypot,
    } = values
    const attempt = {
      submittedType,
      key: crypto.randomUUID(),
      body: JSON.stringify({
        requestType: submittedType,
        name,
        email,
        company: company || undefined,
        message,
        honeypot,
      }),
    }
    attempts.current[submittedType] = attempt
    setFailures((current) => ({ ...current, [submittedType]: undefined }))
    await dispatch(attempt)
  }

  return (
    <div
      id="request-form"
      className="cp-container scroll-mt-6 py-8 sm:py-12 lg:py-16"
    >
      {!requestType ? (
        <div className="cp-grid items-start gap-y-8">
          <div className="col-span-full min-w-0 lg:col-span-7">
            <Badge variant="secondary" className="mb-3 flex">
              Step 1 of 2
            </Badge>
            <h1 ref={heading} tabIndex={-1} className={headingClass}>
              How can we help?
            </h1>
            <p className="cp-intro mt-3 max-w-[48ch]">
              Choose what you need help with to see the right form.
            </p>
            <ul role="list" className="mt-6 grid max-w-[720px] gap-3 sm:mt-8">
              {intakeRequestTypes.map((type) => {
                const Icon = icons[type]
                const { label, purpose } = inquiryTypes[type]
                const href = `/contact?type=${type}`
                return (
                  <li key={type}>
                    <a
                      ref={(element) => {
                        choiceLinks.current[type] = element
                      }}
                      href={href}
                      onClick={(event) => {
                        if (!inPlace(event)) return
                        entryOwner.current ??= crypto.randomUUID()
                        window.history.pushState(
                          { inquiryGateway: entryOwner.current },
                          '',
                          href
                        )
                      }}
                      className="group rounded-panel border-control bg-surface-lowest hover:border-accent hover:bg-surface-container-low active:border-accent-pressed flex min-h-16 items-center gap-3 border px-3 py-3 sm:gap-4 sm:px-5 sm:py-4"
                    >
                      <span className="rounded-functional bg-indigo-wash text-primary flex size-9 shrink-0 items-center justify-center sm:size-11">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="font-display block text-base leading-tight font-bold sm:text-xl">
                          {label}
                        </span>
                        <span className="text-muted mt-1 block text-sm sm:text-base">
                          {purpose}
                        </span>
                      </span>
                      <ChevronRight
                        size={20}
                        className="text-muted group-hover:text-accent shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                )
              })}
            </ul>
            <p className="text-muted mt-4 flex flex-wrap items-center gap-x-2 sm:mt-5">
              <CalendarDays
                size={18}
                className="text-primary shrink-0"
                aria-hidden="true"
              />
              <span>Prefer to talk?</span>{' '}
              <a href={bookingUrl} className="cp-text-link">
                Book a call
              </a>
            </p>
          </div>
          <aside
            aria-labelledby="inquiry-next"
            className={`col-span-full min-w-0 lg:col-span-5 ${paperClass}`}
          >
            <h2
              id="inquiry-next"
              className="font-display text-[clamp(1.375rem,2vw,1.875rem)] leading-tight font-bold tracking-tight"
            >
              What happens next
            </h2>
            <ol role="list" className="divide-outline mt-4 divide-y sm:mt-5">
              {steps.map(([title, detail], index) => (
                <li
                  key={title}
                  className="flex gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4 sm:py-4"
                >
                  <span
                    aria-hidden="true"
                    className="bg-indigo-wash text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="text-muted mt-1">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      ) : receipt ? (
        <div className="cp-grid">
          <section
            aria-labelledby="request-heading"
            className={`col-span-full min-w-0 lg:col-span-8 lg:col-start-3 ${paperClass}`}
          >
            <CircleCheck
              size={32}
              className="text-success mb-4"
              aria-hidden="true"
            />
            <h1
              ref={heading}
              id="request-heading"
              tabIndex={-1}
              aria-describedby="request-reference request-type"
              className={headingClass}
            >
              Your request was received.
            </h1>
            <dl className="border-outline mt-6 grid gap-3 border-y py-4">
              <div
                id="request-reference"
                className="flex flex-wrap items-baseline gap-x-2 wrap-anywhere"
              >
                <dt>Reference:</dt>{' '}
                <dd className="text-ink text-xl font-semibold tabular-nums">
                  {receipt.reference}
                </dd>
              </div>
              <div
                id="request-type"
                className="flex flex-wrap items-baseline gap-x-2"
              >
                <dt>Request type:</dt>{' '}
                <dd className="font-semibold">
                  {inquiryTypes[receipt.submittedType].label}
                </dd>
              </div>
            </dl>
            <p className="text-muted mt-4">
              Keep this reference for your records.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button href="/">Return to homepage</Button>
              <Button
                type="button"
                variant="tertiary"
                onClick={() => {
                  resetFocus.current = true
                  setReceipts((current) => ({
                    ...current,
                    [receipt.submittedType]: undefined,
                  }))
                  goToChoices()
                }}
              >
                Send another inquiry
              </Button>
            </div>
            <div className="border-outline mt-6 border-t pt-4">
              <h2 className="font-semibold">Optional: Schedule a call</h2>
              <p className="text-muted mt-1 text-sm">
                Sending an inquiry does not book a call.
              </p>
              <a
                href={
                  receipt.bookingToken
                    ? `${bookingUrl}?${new URLSearchParams({ utm_content: receipt.bookingToken })}`
                    : bookingUrl
                }
                referrerPolicy="no-referrer"
                className="cp-text-link"
              >
                Book a call
              </a>
            </div>
          </section>
        </div>
      ) : (
        <div className="cp-grid items-start gap-y-6">
          <div className="col-span-full min-w-0 lg:col-span-5">
            <a
              href="/contact"
              className="cp-text-link gap-2"
              onClick={(event) => {
                if (inPlace(event)) goToChoices()
              }}
            >
              <ArrowLeft size={18} aria-hidden="true" /> Back to request types
            </a>
            <Badge
              variant="secondary"
              className="mt-3 mb-3 flex h-auto max-w-full whitespace-normal sm:mt-5"
            >
              Step 2 of 2 · {inquiryTypes[requestType].label}
            </Badge>
            <h1
              ref={heading}
              id="request-heading"
              tabIndex={-1}
              className={headingClass}
            >
              {inquiryTypes[requestType].heading}
            </h1>
            <p className="cp-intro mt-3 max-w-[36ch]">
              {inquiryTypes[requestType].intro}
            </p>
          </div>
          <div className="col-span-full min-w-0 lg:col-span-7">
            <RequestForm
              key={requestType}
              requestType={requestType}
              getDraft={getDraft}
              busy={sending !== undefined}
              sending={sending === requestType}
              failure={failures[requestType]}
              focusRecovery={
                sending !== requestType && failures[requestType] !== undefined
              }
              onDraft={saveDraft}
              onStart={() => {
                if (started.current) return
                started.current = true
                trackEvent({ name: 'form_start', ...analytics })
              }}
              runExclusive={runExclusive}
              onSend={send}
              onRetry={() => {
                const attempt = attempts.current[requestType]
                if (attempt && failures[requestType] === 'unconfirmed')
                  return runExclusive(() => dispatch(attempt))
              }}
              onStartDifferent={() => {
                if (locked.current) return
                delete attempts.current[requestType]
                setFailures((current) => ({
                  ...current,
                  [requestType]: undefined,
                }))
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
