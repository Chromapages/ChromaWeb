'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import {
  type SubmitEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { requestSchema, type RequestFormValues } from '@/lib/validation/request'
import type { IntakeRequestType } from '@/types/intake'
import { inquiryTypes } from './inquiry-types'

export type InquiryDraft = Pick<
  RequestFormValues,
  'name' | 'email' | 'company' | 'message'
>
export type InquiryFailure = 'rejected' | 'unconfirmed' | 'conflict'

const emptyDraft: InquiryDraft = {
  name: '',
  email: '',
  company: '',
  message: '',
}
const fields = ['name', 'email', 'company', 'message'] as const
type FieldName = (typeof fields)[number]
const fieldId = (name: FieldName) => `request-${name}`

const failureText: Record<InquiryFailure, string> = {
  rejected:
    'We couldn’t accept this inquiry. Check your entries and try again.',
  unconfirmed:
    'We couldn’t confirm receipt. Retrying the same inquiry won’t send it twice.',
  conflict:
    'This retry doesn’t match the previous attempt. We couldn’t confirm receipt.',
}

const recoveryHeading: Record<InquiryFailure, string> = {
  rejected: 'Check your entries',
  unconfirmed: 'Receipt not confirmed',
  conflict: 'Retry did not match',
}

const primaryActionClass =
  'touch-manipulation transition-none active:border-ink disabled:active:border-transparent aria-disabled:border-control aria-disabled:bg-surface-container aria-disabled:text-ink aria-disabled:active:border-control'

// Keep the server markup and the first hydration render disabled.
const subscribeToHydration = () => () => {}
const hydratedOnClient = () => true
const hydratedOnServer = () => false

type RequestFormProps = {
  requestType: IntakeRequestType
  getDraft: (type: IntakeRequestType) => InquiryDraft | undefined
  busy: boolean
  sending: boolean
  failure?: InquiryFailure
  focusRecovery: boolean
  onDraft: (type: IntakeRequestType, draft: InquiryDraft) => void
  onStart: () => void
  runExclusive: (action: () => Promise<void>) => Promise<void>
  onSend: (values: RequestFormValues) => Promise<void>
  onRetry: () => void
  onStartDifferent: () => void
}

export default function RequestForm({
  requestType,
  getDraft,
  busy,
  sending,
  failure,
  focusRecovery,
  onDraft,
  onStart,
  runExclusive,
  onSend,
  onRetry,
  onStartDifferent,
}: RequestFormProps) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    hydratedOnClient,
    hydratedOnServer
  )
  const errorSummary = useRef<HTMLDivElement>(null)
  const recoveryTitle = useRef<HTMLHeadingElement>(null)
  const lastRecoveryFocus = useRef(focusRecovery)
  const [recoveryAnnounced, setRecoveryAnnounced] = useState(false)

  const {
    register,
    handleSubmit,
    subscribe,
    formState: { errors, submitCount },
    reset,
    setFocus,
  } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { ...emptyDraft, requestType, honeypot: '' },
    shouldFocusError: false,
    reValidateMode: 'onChange',
  })

  const copy = inquiryTypes[requestType]
  const unresolved = failure === 'unconfirmed' || failure === 'conflict'
  const invalidFields = fields.filter((name) => errors[name]?.message)

  useEffect(() => {
    const saved = getDraft(requestType)
    if (saved) reset({ ...saved, requestType, honeypot: '' })

    return subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        const { name, email, company, message } = values
        onDraft(requestType, { name, email, company, message })
      },
    })
  }, [getDraft, onDraft, requestType, reset, subscribe])

  useEffect(() => {
    if (submitCount) errorSummary.current?.focus()
  }, [submitCount])

  useLayoutEffect(() => {
    const previous = lastRecoveryFocus.current
    lastRecoveryFocus.current = focusRecovery
    if (!focusRecovery || previous) return

    // A late reply must not take focus from navigation or another control.
    const active = document.activeElement
    if (
      document.visibilityState === 'hidden' ||
      (active !== document.body &&
        active !== document.documentElement &&
        active?.id !== 'request-submit' &&
        active?.id !== 'request-retry' &&
        active?.id !== 'request-start-different')
    )
      return

    const title = recoveryTitle.current
    const action =
      title?.parentElement?.querySelector<HTMLButtonElement>(
        '#request-retry, #request-start-different'
      ) ??
      title
        ?.closest('form')
        ?.querySelector<HTMLButtonElement>('#request-submit')
    if (!title || !action) return
    title.focus({ preventScroll: true })

    const viewport = window.visualViewport
    const top = (viewport?.offsetTop ?? 0) + 8
    const bottom =
      (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 8
    const titleBox = title.getBoundingClientRect()
    const actionBottom = action.getBoundingClientRect().bottom
    // When zoom or the software keyboard leaves too little room, keep the heading in view.
    const targetBottom =
      actionBottom - titleBox.top <= bottom - top
        ? actionBottom
        : titleBox.bottom
    const delta =
      titleBox.top < top
        ? titleBox.top - top
        : Math.max(0, targetBottom - bottom)
    if (delta) window.scrollBy({ top: delta, behavior: 'instant' })
  }, [focusRecovery])

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!hydrated || busy || unresolved) return
    setRecoveryAnnounced(false)
    return runExclusive(() => handleSubmit(onSend)())
  }

  const validationProps = (name: FieldName, help = false) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby':
      [
        errors[name] ? `${fieldId(name)}-error` : null,
        help ? `${fieldId(name)}-help` : null,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
  })

  const inputProps = (name: FieldName, help = false) => ({
    ...register(name),
    ...validationProps(name, help),
    id: fieldId(name),
    readOnly: unresolved,
  })

  return (
    <div className="rounded-structural border-outline bg-surface-lowest w-full max-w-[640px] border p-5 sm:p-8">
      <noscript>JavaScript is required to submit this form.</noscript>
      <form
        method="post"
        noValidate
        className="space-y-5"
        aria-labelledby="request-heading"
        aria-busy={sending}
        onSubmit={onSubmit}
      >
        {invalidFields.length > 0 ? (
          <Alert
            ref={errorSummary}
            variant="destructive"
            role="group"
            aria-labelledby="request-errors-heading"
            tabIndex={-1}
            className="scroll-mt-6"
          >
            <AlertTitle id="request-errors-heading">
              Check your answers
            </AlertTitle>
            <ul className="mt-2">
              {invalidFields.map((name) => (
                <li key={name}>
                  <a
                    href={`#${fieldId(name)}`}
                    onClick={(event) => {
                      event.preventDefault()
                      setFocus(name)
                    }}
                    className="inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {errors[name]?.message}
                  </a>
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        <fieldset disabled={!hydrated || sending} className="min-w-0">
          <div className="grid gap-5 lg:grid-cols-2" onFocus={onStart}>
            <Field
              name="name"
              label="Your name"
              required
              error={errors.name?.message}
            >
              <Input
                {...inputProps('name')}
                type="text"
                autoComplete="name"
                required
              />
            </Field>
            <Field
              name="email"
              label="Email address"
              required
              error={errors.email?.message}
            >
              <Input
                {...inputProps('email')}
                type="email"
                autoComplete="email"
                spellCheck={false}
                required
              />
            </Field>
            <Field
              name="company"
              label="Business name"
              error={errors.company?.message}
            >
              <Input
                {...inputProps('company')}
                type="text"
                autoComplete="organization"
                maxLength={120}
              />
            </Field>
            <Field
              name="message"
              label={copy.messageLabel}
              help={copy.messageHelp}
              required
              error={errors.message?.message}
            >
              <Textarea {...inputProps('message', true)} rows={4} required />
            </Field>
          </div>

          <div className="sr-only" aria-hidden="true">
            <label htmlFor="request-honeypot">Leave this field empty</label>
            <input
              {...register('honeypot')}
              id="request-honeypot"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
        </fieldset>

        <p className="border-outline text-muted border-t pt-3 text-sm">
          Before sending, read the{' '}
          <Link
            href="/privacy-policy"
            target="_blank"
            rel="noopener"
            className="text-primary font-semibold underline underline-offset-4 hover:decoration-2"
          >
            Privacy policy (opens in a new tab)
          </Link>
          .
        </p>

        {failure ? (
          <Alert
            variant="destructive"
            role="region"
            aria-labelledby="request-recovery-heading"
          >
            <AlertTitle
              ref={recoveryTitle}
              onFocus={() => setRecoveryAnnounced(true)}
              id="request-recovery-heading"
              tabIndex={-1}
              aria-describedby="request-recovery-description"
              className="font-display text-error w-fit max-w-full text-lg leading-tight font-bold"
            >
              {recoveryHeading[failure]}
            </AlertTitle>
            <AlertDescription id="request-recovery-description">
              {failureText[failure]}
            </AlertDescription>
            {unresolved ? (
              <>
                {failure === 'unconfirmed' ? (
                  <Button
                    id="request-retry"
                    type="button"
                    aria-disabled={busy || undefined}
                    className={`mt-3 w-full sm:w-auto ${primaryActionClass}`}
                    onClick={() => {
                      if (busy) return
                      setRecoveryAnnounced(false)
                      onRetry()
                    }}
                  >
                    {sending ? 'Sending…' : 'Retry the same inquiry'}
                  </Button>
                ) : null}
                <div className="border-outline mt-3 border-t pt-3">
                  <p
                    id="request-duplicate-warning"
                    className="text-muted text-sm"
                  >
                    These entries are read-only. The previous attempt may
                    already have been saved. Start a different inquiry only if
                    you intend to send a separate request.
                  </p>
                  <Button
                    id="request-start-different"
                    type="button"
                    variant={failure === 'conflict' ? 'primary' : 'tertiary'}
                    aria-disabled={busy || undefined}
                    aria-describedby="request-duplicate-warning"
                    className={
                      failure === 'conflict'
                        ? `mt-1 w-full sm:w-auto ${primaryActionClass}`
                        : 'mt-1 touch-manipulation transition-none'
                    }
                    onClick={() => {
                      if (busy) return
                      onStartDifferent()
                      setFocus('name')
                    }}
                  >
                    Start a different inquiry
                  </Button>
                </div>
              </>
            ) : null}
          </Alert>
        ) : null}
        {!unresolved ? (
          <Button
            id="request-submit"
            type="submit"
            disabled={!hydrated}
            aria-disabled={busy || undefined}
            className={`w-full ${primaryActionClass}`}
          >
            {sending ? 'Sending…' : copy.submitLabel}
          </Button>
        ) : null}
      </form>
      <p
        role="status"
        className={busy && !sending ? 'text-muted mt-3 text-sm' : 'sr-only'}
      >
        {sending
          ? 'Sending…'
          : busy
            ? 'Another inquiry is sending…'
            : failure && !recoveryAnnounced
              ? failureText[failure]
              : ''}
      </p>
    </div>
  )
}

type FieldProps = {
  name: FieldName
  label: string
  required?: boolean
  help?: string
  error?: string
  children: React.ReactNode
}

function Field({ name, label, required, help, error, children }: FieldProps) {
  const id = fieldId(name)
  return (
    <div
      className={`min-w-0 space-y-2 ${name === 'company' || name === 'message' ? 'lg:col-span-2' : ''}`}
    >
      <Label htmlFor={id}>
        {label}{' '}
        <span className="text-muted font-normal">
          ({required ? 'required' : 'optional'})
        </span>
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-error text-sm">
          {error}
        </p>
      ) : null}
      {help ? (
        <p id={`${id}-help`} className="text-muted text-sm">
          {help}
        </p>
      ) : null}
    </div>
  )
}
