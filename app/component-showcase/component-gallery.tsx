'use client'

import { useRef, useState } from 'react'
import Button from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const feedbackExamples = {
  info: {
    title: 'Information',
    description:
      'This is a component example, not an inquiry or a saved request.',
  },
  rejected: {
    title: 'Entries need attention',
    description:
      'Example: a request was rejected. Keep the entries available for correction.',
  },
  unconfirmed: {
    title: 'Receipt not confirmed',
    description:
      'Example: the outcome is unknown. Do not present this as a failure that is safe to resubmit.',
  },
  conflict: {
    title: 'Retry does not match',
    description:
      'Example: the retry differs from the original attempt. Do not create another request automatically.',
  },
  resolved: {
    title: 'Resolved preview',
    description:
      'Only this local example changed. No inquiry was sent and no receipt was created.',
  },
}
type FeedbackState = keyof typeof feedbackExamples

export default function ComponentGallery() {
  const [action, setAction] = useState(
    'Choose an action to inspect its feedback.'
  )
  const [paperActivated, setPaperActivated] = useState(false)
  const [inkActivated, setInkActivated] = useState(false)
  const [pending, setPending] = useState(false)
  const [name, setName] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [fieldResult, setFieldResult] = useState('')
  const [feedback, setFeedback] = useState<FeedbackState>('info')
  const nameInput = useRef<HTMLInputElement>(null)
  const feedbackSelect = useRef<HTMLSelectElement>(null)
  const example = feedbackExamples[feedback]

  function validateName() {
    const missing = !name.trim()
    setInvalid(missing)
    setFieldResult(
      missing
        ? 'Enter a name to complete the local check.'
        : 'Name is present. This local check did not send or save anything.'
    )
    if (missing) nameInput.current?.focus()
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="cp-container max-w-6xl py-8 sm:py-12"
    >
      <header className="max-w-3xl">
        <h1 className="font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          Component showcase
        </h1>
        <p className="text-muted mt-3 text-lg">
          Precision Chroma, using the same components as the website. Inspect
          states here before changing a live flow.
        </p>
        <p className="border-outline text-muted mt-4 border-y py-3 text-sm">
          Development only. Examples stay in memory; nothing is submitted,
          booked or stored. Use synthetic values only.
        </p>
        <noscript>
          All examples are readable, but local interaction previews require
          JavaScript.
        </noscript>
      </header>

      <nav
        aria-label="Showcase sections"
        className="border-outline mt-4 flex flex-wrap gap-x-6 gap-y-1 border-b pb-4"
      >
        <a href="#actions" className="cp-text-link">
          Actions
        </a>
        <a href="#fields" className="cp-text-link">
          Fields
        </a>
        <a href="#feedback" className="cp-text-link">
          Feedback
        </a>
        <a href="#surfaces" className="cp-text-link">
          Surfaces
        </a>
      </nav>
      <p className="text-muted mt-4 max-w-prose text-sm">
        Tab through the examples to inspect real focus rings. Hover and press
        the controls to inspect those states; they are not painted-on
        imitations.
      </p>

      <section
        id="actions"
        aria-labelledby="actions-heading"
        className="scroll-mt-6 py-10 sm:py-12"
      >
        <h2 id="actions-heading" className="font-display text-2xl font-bold">
          Actions
        </h2>
        <p className="text-muted mt-2 max-w-prose">
          A single Button handles actions and links. The examples below do not
          emit CTA analytics.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() =>
              setAction('Primary action activated. No request was sent.')
            }
          >
            Primary action
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              setAction('Secondary action activated. No request was sent.')
            }
          >
            Secondary action
          </Button>
          <Button
            type="button"
            variant="tertiary"
            onClick={() =>
              setAction('Text action activated. No request was sent.')
            }
          >
            Text action
          </Button>
          <Button type="button" disabled>
            Unavailable action
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button href="#fields" variant="secondary">
            Go to field examples
          </Button>
          <Button
            type="button"
            className="max-w-full sm:max-w-sm"
            onClick={() =>
              setAction(
                'The long-label example activated without truncating its label.'
              )
            }
          >
            Review the example with a deliberately longer action label
          </Button>
        </div>
        <p role="status" className="text-muted mt-4 min-h-6 text-sm">
          {action}
        </p>
        <div className="border-outline mt-6 border-t pt-5">
          <h3 className="font-semibold">Pending action</h3>
          <p className="text-muted mt-1 max-w-prose text-sm">
            Start and reset this state explicitly. There is no timer, server
            operation or simulated delivery.
          </p>
          <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              id="showcase-pending"
              type="button"
              className="grid max-w-full"
              disabled={pending}
              aria-busy={pending}
              onClick={() => setPending(true)}
            >
              <span
                aria-hidden={pending}
                className={`col-start-1 row-start-1 ${pending ? 'invisible' : ''}`}
              >
                Start pending preview
              </span>
              <span
                aria-hidden={!pending}
                className={`col-start-1 row-start-1 ${pending ? '' : 'invisible'}`}
              >
                Working…
              </span>
            </Button>
            <Button
              id="showcase-reset-pending"
              type="button"
              variant="secondary"
              disabled={!pending}
              onClick={() => setPending(false)}
            >
              Reset pending preview
            </Button>
          </div>
          <p role="status" className="text-muted mt-3 min-h-6 text-sm">
            {pending
              ? 'Local pending state. Use Reset pending preview to return to idle.'
              : 'Idle. No operation is running.'}
          </p>
        </div>
      </section>

      <section
        id="fields"
        aria-labelledby="fields-heading"
        className="border-outline scroll-mt-6 border-t py-10 sm:py-12"
      >
        <h2 id="fields-heading" className="font-display text-2xl font-bold">
          Fields and validation
        </h2>
        <p className="text-muted mt-2 max-w-prose">
          Labels, help and errors stay attached to their native controls.
          Disabled and read-only are different states.
        </p>
        <div className="mt-6 grid min-w-0 gap-6 md:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="showcase-name">Editable name</Label>
            <Input
              id="showcase-name"
              ref={nameInput}
              value={name}
              placeholder="Example name"
              autoComplete="off"
              aria-invalid={invalid || undefined}
              aria-describedby={
                invalid
                  ? 'showcase-name-help showcase-name-error'
                  : 'showcase-name-help'
              }
              onChange={(event) => {
                setName(event.target.value)
                setInvalid(false)
                setFieldResult('')
              }}
            />
            <p id="showcase-name-help" className="text-muted text-sm">
              Leave this blank, then choose Validate sample to inspect an error.
            </p>
            {invalid && (
              <p id="showcase-name-error" className="text-error text-sm">
                Enter an example name.
              </p>
            )}
            <Button
              id="showcase-validate"
              type="button"
              variant="secondary"
              onClick={validateName}
            >
              Validate sample
            </Button>
            <p role="status" className="text-muted min-h-6 text-sm">
              {fieldResult}
            </p>
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="showcase-long-label">
              A deliberately longer field label that must remain readable on a
              narrow screen
            </Label>
            <Input
              id="showcase-long-label"
              placeholder="Labels wrap; controls stay usable"
              autoComplete="off"
              aria-describedby="showcase-long-help"
            />
            <p id="showcase-long-help" className="text-muted text-sm">
              Long labels and help text must not shrink the control or overlap
              another example.
            </p>
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="showcase-disabled">Disabled field</Label>
            <Input
              id="showcase-disabled"
              defaultValue="Unavailable example"
              disabled
              aria-describedby="showcase-disabled-help"
            />
            <p id="showcase-disabled-help" className="text-muted text-sm">
              Unavailable for editing and skipped in the keyboard sequence.
            </p>
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="showcase-readonly">Read-only value</Label>
            <Input
              id="showcase-readonly"
              defaultValue="LOCAL-EXAMPLE"
              readOnly
              aria-describedby="showcase-readonly-help"
            />
            <p id="showcase-readonly-help" className="text-muted text-sm">
              Still focusable and selectable, but not editable. This is not a
              receipt.
            </p>
          </div>
          <div className="min-w-0 space-y-2 md:col-span-2">
            <Label htmlFor="showcase-message">Longer message</Label>
            <Textarea
              id="showcase-message"
              rows={4}
              defaultValue="This synthetic message demonstrates a multiline control. Try longer text, line breaks, and keyboard navigation. Nothing entered here is saved."
              aria-describedby="showcase-message-help"
            />
            <p id="showcase-message-help" className="text-muted text-sm">
              The native textarea can resize vertically. A long message must not
              widen the page.
            </p>
          </div>
        </div>
      </section>

      <section
        id="feedback"
        aria-labelledby="feedback-heading"
        className="border-outline scroll-mt-6 border-t py-10 sm:py-12"
      >
        <h2 id="feedback-heading" className="font-display text-2xl font-bold">
          Feedback and recovery
        </h2>
        <p className="text-muted mt-2 max-w-prose">
          Persistent, labeled regions keep an outcome available. A toast is not
          the only record of an important result.
        </p>
        <div className="mt-6 max-w-2xl space-y-3">
          <Label htmlFor="showcase-feedback">Example state</Label>
          <select
            id="showcase-feedback"
            ref={feedbackSelect}
            value={feedback}
            onChange={(event) =>
              setFeedback(event.target.value as FeedbackState)
            }
            className="rounded-functional border-control bg-surface-lowest text-ink min-h-12 w-full border px-4 py-3 text-base"
          >
            <option value="info">Information</option>
            <option value="rejected">Rejected</option>
            <option value="unconfirmed">Unconfirmed outcome</option>
            <option value="conflict">Conflicting retry</option>
            <option value="resolved">Resolved local preview</option>
          </select>
          <Alert
            role="region"
            aria-labelledby="showcase-feedback-title"
            variant={
              feedback === 'info' || feedback === 'resolved'
                ? 'default'
                : 'destructive'
            }
          >
            <AlertTitle id="showcase-feedback-title">
              {example.title}
            </AlertTitle>
            <AlertDescription>{example.description}</AlertDescription>
            {feedback !== 'info' && feedback !== 'resolved' && (
              <Button
                id="showcase-resolve"
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={() => {
                  setFeedback('resolved')
                  feedbackSelect.current?.focus()
                }}
              >
                Show resolved preview
              </Button>
            )}
          </Alert>
          <p role="status" className="text-muted min-h-6 text-sm">
            Selected example: {example.title}. No network operation.
          </p>
        </div>
      </section>

      <section
        id="surfaces"
        aria-labelledby="surfaces-heading"
        className="border-outline scroll-mt-6 border-t py-10 sm:py-12"
      >
        <h2 id="surfaces-heading" className="font-display text-2xl font-bold">
          Paper and Ink
        </h2>
        <p className="text-muted mt-2 max-w-prose">
          Ink is a section context, not a full dark theme. Field controls retain
          their Paper surface. Outline actions and destructive alerts are shown
          on light surfaces only.
        </p>
        <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-2">
          <div className="rounded-panel border-outline bg-surface-lowest min-w-0 border p-5 sm:p-6">
            <h3 className="font-display text-xl font-bold">Paper</h3>
            <p className="text-muted mt-2 text-sm">
              Primary action and a supporting text link.
            </p>
            <div className="mt-5 space-y-2">
              <Label htmlFor="showcase-paper">Paper field</Label>
              <Input
                id="showcase-paper"
                defaultValue="Editable example"
                autoComplete="off"
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={() => setPaperActivated(true)}>
                Try Paper action
              </Button>
              <Button href="#fields" variant="tertiary">
                Read field examples
              </Button>
            </div>
            <p
              id="showcase-paper-result"
              role="status"
              className="text-muted mt-3 min-h-6 text-sm"
            >
              {paperActivated
                ? 'Paper action activated. No request was sent.'
                : 'Activate the Paper action to inspect its local result.'}
            </p>
          </div>
          <div className="cp-dark rounded-panel border-outline-dark min-w-0 border p-5 sm:p-6">
            <h3 className="font-display text-xl font-bold">Ink</h3>
            <p className="text-muted-dark mt-2 text-sm">
              The same components in the existing dark section context.
            </p>
            <div className="mt-5 space-y-2">
              <Label htmlFor="showcase-ink">Ink section field</Label>
              <Input
                id="showcase-ink"
                defaultValue="Paper control on Ink"
                autoComplete="off"
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={() => setInkActivated(true)}>
                Try Ink action
              </Button>
              <Button href="#fields" variant="tertiary">
                Read field examples
              </Button>
            </div>
            <p
              id="showcase-ink-result"
              role="status"
              className="text-muted-dark mt-3 min-h-6 text-sm"
            >
              {inkActivated
                ? 'Ink action activated. No request was sent.'
                : 'Activate the Ink action to inspect its local result.'}
            </p>
          </div>
        </div>
      </section>
      <footer className="border-outline text-muted border-t py-6 text-sm">
        Local reference only. Reloading clears the interactive previews; no
        application data or browser storage is used.
      </footer>
    </main>
  )
}
