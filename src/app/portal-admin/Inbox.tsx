'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { IntakeRequest as ContactRequest, IntakeRequestType, IntakeStatus } from '@/types/intake'
import { serviceOffers } from '@/lib/service-offers'
import { StaffShell, StaffSignInForm, StaffTitle } from './StaffForms'
import { assignFollowUp, firstReply, followUp, recordFirstReply } from './follow-up'

const statusLabels = {
  new: 'New',
  active: 'In Progress',
  waiting_for_client: 'Waiting for Client',
  done: 'Completed',
  in_review: 'In Review (legacy)',
} as const satisfies Record<IntakeStatus, string>

const requestTypeLabels = {
  prospect: 'Project inquiry',
  client: 'Client support',
  question: 'Question',
} as const satisfies Record<IntakeRequestType, string>

const requestTextFields = [
  'id',
  'reference',
  'name',
  'email',
  'company',
  'projectType',
  'budgetRange',
  'message',
  'notes',
  'notesVersion',
  'createdAt',
  'updatedAt',
] as const

type IntakeRequest = ContactRequest & { notesVersion: string }
type RequestPatch = Partial<Pick<IntakeRequest, 'status' | 'notes'>>
type Draft = { text: string; notesVersion: string }
type Lock = 'expired' | 'verification_required' | 'denied' | 'limited' | 'unavailable'
type SaveState = {
  id: string
  field: 'status' | 'notes'
  phase: 'pending' | 'saved' | 'error' | 'conflict'
}
type Filter = 'all' | IntakeStatus
type ListLoad = 'initial' | 'refresh' | 'older'

type ListLoadOptions = {
  mode: ListLoad
  cursor?: string
  pages?: number
  selectedId?: string | null
  signal?: AbortSignal
}

const statuses = Object.keys(statusLabels) as IntakeStatus[]
const filterLabels = {
  all: 'All Requests',
  ...statusLabels,
} as const
const filters: Filter[] = ['all', ...statuses]
const notesLimit = 5000
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const timestampFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const actionClass =
  'inline-flex min-h-11 items-center justify-center rounded-functional border border-muted-dark px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60'
const inputClass =
  'w-full min-w-0 rounded-functional border border-muted-dark bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-60'
const cardClass =
  'rounded-panel border border-outline-dark bg-slate-900 p-4 sm:p-5'
const badgeClass =
  'inline-flex rounded-full border px-2.5 py-0.5 h-auto whitespace-normal border-outline-dark text-sm text-muted-dark'

function isIntakeRequest(value: unknown): value is IntakeRequest {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    requestTextFields.every((field) => typeof row[field] === 'string') &&
    typeof row.status === 'string' &&
    Object.hasOwn(statusLabels, row.status) &&
    typeof row.requestType === 'string' &&
    Object.hasOwn(requestTypeLabels, row.requestType)
  )
}

function formatDate(value: string, format = dateFormat) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unavailable' : format.format(date)
}

async function accessFailure(response: Response): Promise<Lock | null> {
  if (response.status === 401) return 'expired'
  if (response.status === 429) return 'limited'
  if (response.status === 503) return 'unavailable'
  if (response.status === 403) {
    const body = await response.json().catch(() => null)
    return body?.code === 'verification_required' ? 'verification_required' : 'denied'
  }
  return null
}

const lockMessages: Record<Lock, string> = {
  expired: 'Your session ended. Sign in again to continue.',
  verification_required: 'Verify your sign-in again before opening the inbox.',
  denied: 'This account no longer has access to this inbox tab. Contact your ChromaPages administrator if you need help.',
  limited: 'Too many requests. Wait a few minutes, then check your access again.',
  unavailable: 'The staff inbox is temporarily unavailable. Check your access again in a few minutes.',
}

export default function AdminDashboardPage({accountId, expiresAt, showClientProjects}: {
  accountId: string; expiresAt: string; showClientProjects: boolean;
}) {
  const [requests, setRequests] = useState<IntakeRequest[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [pendingLoad, setPendingLoad] = useState<ListLoad | null>('initial')
  const [error, setError] = useState<string | null>(null)
  const [olderError, setOlderError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [needsReview, setNeedsReview] = useState(false)
  const [unanswered, setUnanswered] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [receiptResult, setReceiptResult] = useState<IntakeRequest | null>(null)
  const [receiptMessage, setReceiptMessage] = useState('')
  const [lookingUpReceipt, setLookingUpReceipt] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [save, setSave] = useState<SaveState | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [lock, setLock] = useState<Lock | null>(null)
  const [checking, setChecking] = useState(false)
  const busy = useRef(false)
  const pagesLoaded = useRef(0)
  const dataScope = useRef(0)
  const inbox = useRef<HTMLDivElement>(null)
  const checkInFlight = useRef<AbortController | null>(null)
  const sessionTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const deadline = useRef<number | null>(null)
  const dirty = Object.keys(drafts).length > 0

  const lockInbox = useCallback((reason: Lock) => {
    ++dataScope.current
    checkInFlight.current?.abort()
    if (sessionTimer.current) clearTimeout(sessionTimer.current)
    setLock(reason)
    setChecking(false)
    setRequests([])
    setNextCursor(null)
    setSave(null)
    setSearch('')
    setReceiptResult(null)
    setReceiptMessage('')
    setLookingUpReceipt(false)
    if (reason === 'denied') {
      setDrafts({})
      setSelectedId(null)
    }
  }, [])

  const loadRequests = useCallback(
    async ({
      mode,
      cursor,
      pages = 1,
      selectedId,
      signal,
    }: ListLoadOptions) => {
      const timeout = AbortSignal.timeout(15_000)
      const fetchSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
      const fetched = new Map<string, IntakeRequest>()
      const visited = new Set<string>()
      const scope = dataScope.current
      let next = cursor ?? null
      let pageCount = 0

      try {
        do {
          if (next !== null) visited.add(next)
          const query =
            next === null ? '' : `?${new URLSearchParams({ cursor: next })}`
          const response = await fetch(`/api/admin/requests${query}`, {
            cache: 'no-store',
            headers: { 'x-staff-account': accountId },
            signal: fetchSignal,
          })
          const failure = await accessFailure(response)
          if (signal?.aborted || scope !== dataScope.current) return
          if (failure) {
            lockInbox(failure)
            return
          }
          if (!response.ok) throw new Error()
          const data = await response.json()
          const rows: unknown = data?.requests
          const nextValue: unknown = data?.nextCursor
          if (
            data?.success !== true ||
            !Array.isArray(rows) ||
            !rows.every(isIntakeRequest) ||
            (nextValue !== null &&
              (typeof nextValue !== 'string' ||
                !nextValue ||
                visited.has(nextValue)))
          ) {
            throw new Error()
          }
          for (const row of rows) {
            if (!fetched.has(row.id)) fetched.set(row.id, row)
          }
          next = nextValue
          pageCount++
        } while (
          next !== null &&
          (pageCount < pages ||
            (selectedId != null && !fetched.has(selectedId)))
        )

        if (signal?.aborted || scope !== dataScope.current) return
        if (mode === 'older') {
          setRequests((current) => {
            const seen = new Set(current.map((row) => row.id))
            const merged = [...current]
            for (const row of fetched.values()) {
              if (!seen.has(row.id)) merged.push(row)
            }
            return merged
          })
          pagesLoaded.current += pageCount
        } else {
          setRequests([...fetched.values()])
          pagesLoaded.current = pageCount
        }
        setDrafts((current) => {
          const confirmed = Object.keys(current).filter((id) => fetched.get(id)?.notes === current[id].text)
          if (!confirmed.length) return current
          const next = {...current}
          for (const id of confirmed) delete next[id]
          return next
        })
        setSave((current) => {
          if (!current || current.field !== 'notes' || current.phase !== 'error') return current
          const saved = fetched.get(current.id)
          return saved ? null : current
        })
        if (
          next === null &&
          document.activeElement?.id === 'load-older-requests'
        ) {
          document.getElementById('request-search')?.focus()
        }
        setNextCursor(next)
      } catch {
        if (signal?.aborted || scope !== dataScope.current) return
        if (mode === 'older') {
          setOlderError(
            'Couldn’t load older requests. Try again or refresh the list.'
          )
        } else {
          setError(
            mode === 'refresh'
              ? 'Couldn’t refresh requests. The list hasn’t changed. Try again.'
              : 'Couldn’t load requests. Try refreshing the list.'
          )
        }
      } finally {
        if (!signal?.aborted && scope === dataScope.current) setPendingLoad(null)
      }
    },
    [accountId, lockInbox]
  )

  useEffect(() => {
    const controller = new AbortController()
    // Let cleanup cancel an obsolete mount before it starts a request.
    queueMicrotask(() => {
      if (!controller.signal.aborted)
        void loadRequests({ mode: 'initial', signal: controller.signal })
    })
    return () => controller.abort()
  }, [loadRequests])

  const checkSession = useCallback(async function checkSession(mode: 'check' | 'activity' | 'resume') {
    if (document.visibilityState === 'hidden') return
    if (checkInFlight.current && mode === 'activity') return
    checkInFlight.current?.abort()
    const controller = new AbortController()
    checkInFlight.current = controller
    if (mode !== 'activity') setChecking(true)
    try {
      const response = await fetch('/api/admin/requests/session', {
        method: mode === 'activity' ? 'POST' : 'GET',
        cache: 'no-store',
        headers: { 'x-staff-account': accountId },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
      })
      const failure = await accessFailure(response)
      if (controller.signal.aborted) return
      if (failure) return lockInbox(failure)
      if (!response.ok) throw new Error()
      const access = await response.json()
      if (controller.signal.aborted || document.visibilityState !== 'visible') return
      if (access.accountId !== accountId) return lockInbox('denied')
      if (!Number.isFinite(access.remainingMs) || access.remainingMs <= 0) return lockInbox('expired')
      deadline.current = performance.now() + access.remainingMs
      if (sessionTimer.current) clearTimeout(sessionTimer.current)
      sessionTimer.current = setTimeout(() => void checkSession('check'), access.remainingMs)
      inbox.current?.removeAttribute('data-staff-suspended')
      if (mode === 'resume') {
        setLock(null)
        setError(null)
        setOlderError(null)
        setPendingLoad('refresh')
        await loadRequests({ mode: 'refresh', pages: 1, selectedId, signal: controller.signal })
      }
    } catch {
      if (!controller.signal.aborted) lockInbox('unavailable')
    } finally {
      if (checkInFlight.current === controller) {
        checkInFlight.current = null
        if (!controller.signal.aborted) setChecking(false)
      }
    }
  }, [accountId, loadRequests, lockInbox, selectedId])

  const sessionCheck = useRef(checkSession)
  useEffect(() => { sessionCheck.current = checkSession }, [checkSession])

  useEffect(() => {
    if (lock || loggingOut) return
    let lastActivity = 0
    const suspend = () => inbox.current?.setAttribute('data-staff-suspended', '')
    const recheck = () => {
      suspend()
      if (document.visibilityState === 'visible') void sessionCheck.current('check')
    }
    const recordActivity = (event: Event) => {
      if (!event.isTrusted || document.visibilityState !== 'visible' || Date.now() - lastActivity < 30_000) return
      lastActivity = Date.now()
      void sessionCheck.current('activity')
    }
    const remaining = deadline.current === null ? Date.parse(expiresAt) - Date.now()
      : deadline.current - performance.now()
    sessionTimer.current = setTimeout(() => void sessionCheck.current('check'), Math.max(0, remaining))
    document.addEventListener('visibilitychange', recheck)
    window.addEventListener('pagehide', suspend)
    window.addEventListener('pageshow', recheck)
    window.addEventListener('focus', recheck)
    document.addEventListener('pointerdown', recordActivity, {passive: true})
    document.addEventListener('keydown', recordActivity)
    return () => {
      if (sessionTimer.current) clearTimeout(sessionTimer.current)
      document.removeEventListener('visibilitychange', recheck)
      window.removeEventListener('pagehide', suspend)
      window.removeEventListener('pageshow', recheck)
      window.removeEventListener('focus', recheck)
      document.removeEventListener('pointerdown', recordActivity)
      document.removeEventListener('keydown', recordActivity)
    }
  }, [expiresAt, lock, loggingOut])

  useEffect(() => {
    if (!dirty) return
    const preventLoss = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', preventLoss)
    return () => window.removeEventListener('beforeunload', preventLoss)
  }, [dirty])

  const resume = useCallback(() => void sessionCheck.current('resume'), [])
  const cancel = useCallback(() => {
    setDrafts({})
    setSelectedId(null)
  }, [])

  function refresh() {
    if (busy.current || pendingLoad !== null) return
    const currentSelection = requests.some((row) => row.id === selectedId)
      ? selectedId
      : null
    busy.current = true
    setPendingLoad('refresh')
    setError(null)
    setOlderError(null)
    void loadRequests({
      mode: 'refresh',
      pages: pagesLoaded.current,
      selectedId: currentSelection,
    }).finally(() => {
      busy.current = false
    })
  }

  function loadOlder() {
    if (busy.current || nextCursor === null) return
    busy.current = true
    setPendingLoad('older')
    setOlderError(null)
    void loadRequests({ mode: 'older', cursor: nextCursor }).finally(() => {
      busy.current = false
    })
  }

  async function fetchReceipt(reference: string) {
    const scope = dataScope.current
    const response = await fetch('/api/admin/requests/receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-staff-account': accountId },
      body: JSON.stringify({reference}),
      signal: AbortSignal.timeout(15_000),
    })
    const failure = await accessFailure(response)
    if (scope !== dataScope.current) return
    if (failure) {
      lockInbox(failure)
      return
    }
    if (response.status === 404) return null
    if (response.status === 400) throw new Error('Enter the full receipt reference, including REQ-.')
    if (!response.ok) throw new Error()
    const data = await response.json()
    if (scope !== dataScope.current) return
    if (data?.success !== true || !isIntakeRequest(data.request)) throw new Error()
    return data.request
  }

  async function lookupReceipt(reference: string) {
    if (busy.current || pendingLoad !== null || checking) return
    busy.current = true
    const scope = dataScope.current
    setLookingUpReceipt(true)
    setReceiptResult(null)
    setReceiptMessage('Looking up receipt…')
    try {
      const result = await fetchReceipt(reference)
      if (result === undefined) return
      setReceiptResult(result)
      if (result) setSelectedId(null)
      setReceiptMessage(result ? 'Receipt found. Request details are ready.' : 'No inquiry matches that receipt.')
    } catch (error) {
      if (scope === dataScope.current) {
        setReceiptMessage(error instanceof Error && error.message.startsWith('Enter the full receipt')
          ? error.message
          : 'Couldn’t look up the receipt. Try again.')
      }
    } finally {
      if (scope === dataScope.current) setLookingUpReceipt(false)
      busy.current = false
    }
  }

  async function logout() {
    if (busy.current) return
    if (dirty && !window.confirm('Sign out and discard the unsaved notes in this tab?')) return
    setDrafts({})
    setRequests([])
    setReceiptResult(null)
    setReceiptMessage('')
    busy.current = true
    setLoggingOut(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/requests/logout', {
        method: 'POST',
        headers: { 'x-staff-account': accountId },
        signal: AbortSignal.timeout(15_000),
      })
      if (response.status !== 204) throw new Error()
      window.location.replace('/portal-admin/login')
    } catch {
      busy.current = false
      setLoggingOut(false)
      setError('Couldn’t confirm sign-out. Try signing out again.')
    }
  }

  async function saveRequest(id: string, patch: RequestPatch) {
    if (busy.current) return
    busy.current = true
    const field = patch.status === undefined ? 'notes' : 'status'
    const scope = dataScope.current
    setSave({ id, field, phase: 'pending' })
    try {
      const response = await fetch(
        `/api/admin/requests/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'x-staff-account': accountId },
          body: JSON.stringify({...patch, notesVersion: patch.notes === undefined ? undefined : drafts[id]?.notesVersion}),
          signal: AbortSignal.timeout(15_000),
        }
      )
      const failure = await accessFailure(response)
      if (scope !== dataScope.current) return
      if (failure) {
        lockInbox(failure)
        return
      }
      if (response.status === 409) {
        setSave({id, field, phase: 'conflict'})
        if (receiptResult?.id === id) {
          const latest = await fetchReceipt(receiptResult.reference)
          if (latest !== undefined) {
            setReceiptResult(latest)
            if (!latest) setReceiptMessage('This inquiry is no longer available.')
          }
        } else {
          setPendingLoad('refresh')
          await loadRequests({mode: 'refresh', selectedId: id})
        }
        return
      }
      if (!response.ok) throw new Error()
      const data = await response.json()
      const updated: unknown = data?.request
      if (scope !== dataScope.current) return
      if (
        data?.success !== true ||
        !isIntakeRequest(updated) ||
        updated.id !== id
      )
        throw new Error()
      setRequests((rows) => rows.map((row) => (row.id === id ? updated : row)))
      setReceiptResult((current) => current?.id === id ? updated : current)
      if (patch.notes !== undefined) {
        setDrafts((current) => {
          if (current[id]?.text !== patch.notes) return current
          const next = { ...current }
          delete next[id]
          return next
        })
      }
      setSave({ id, field, phase: 'saved' })
    } catch {
      if (scope === dataScope.current) setSave({ id, field, phase: 'error' })
    } finally {
      busy.current = false
    }
  }

  const counts = {
    all: requests.length,
    new: 0,
    active: 0,
    waiting_for_client: 0,
    in_review: 0,
    done: 0,
  }
  const query = search.trim().toLowerCase()
  const matches: IntakeRequest[] = []
  let selected: IntakeRequest | null = receiptResult
  for (const request of requests) {
    counts[request.status]++
    if (request.id === selectedId) selected = request
    if (filter !== 'all' && request.status !== filter) continue
    const assignment = followUp(request.notes, now)
    if (needsReview && (request.status === 'done' || (assignment && !assignment.overdue))) continue
    if (unanswered && (request.status === 'done' || firstReply(request.notes))) continue
    if (
      !query ||
      [
        request.reference,
        request.name,
        request.email,
        request.company,
        request.requestType,
        requestTypeLabels[request.requestType],
        assignment?.owner ?? 'Eric',
        request.message,
      ].some((value) => value.toLowerCase().includes(query))
    ) {
      matches.push(request)
    }
  }
  const saving = save?.phase === 'pending'
  const controlsDisabled = pendingLoad !== null || saving || loggingOut || checking || lookingUpReceipt
  const draft = selected ? drafts[selected.id] : undefined

  if (lock === 'expired' || lock === 'verification_required') {
    return <StaffSignInForm initial={{kind: 'sign-in'}} onComplete={resume} onCancel={cancel}
      lockedMessage={`${lockMessages[lock]}${dirty ? ' Unsaved notes are held in this tab for this account.' : ''}`} />
  }
  if (lock) {
    return (
      <StaffShell>
        <StaffTitle focus>Inbox locked</StaffTitle>
        <p role="status">{lockMessages[lock]}</p>
        {lock === 'denied' ? (
          <a className={actionClass} href="/portal-admin/login">Back to staff sign-in</a>
        ) : (
          <button type="button" className={actionClass} onClick={resume} disabled={checking}>
            {checking ? 'Checking access…' : 'Check access again'}
          </button>
        )}
      </StaffShell>
    )
  }

  return (
    <div ref={inbox} inert={checking || loggingOut} className="cp-dark min-h-screen">
      <div className="cp-container grid gap-6 py-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <aside aria-label="Request filters" className="min-w-0">
          <p className="font-semibold text-white">Chromapages</p>
          <p className="text-muted-dark text-sm">Portal Admin</p>
          <ul className="mt-4 flex flex-wrap gap-2 lg:flex-col">
          {filters.filter((value) => value !== 'in_review' || counts.in_review > 0 || filter === value).map((value) => (
              <li key={value}>
                <button
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className="rounded-functional aria-pressed:border-muted-dark flex min-h-11 w-full items-center justify-between gap-3 border border-transparent px-3 py-2 text-left text-sm font-semibold text-white hover:bg-white/10 aria-pressed:bg-slate-800"
                >
                  {filterLabels[value]}
                  <span className="text-muted-dark tabular-nums">
                    {counts[value]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {showClientProjects ? (
            <a href="/portal-admin/clients" className={`${actionClass} mt-4`}>Client projects</a>
          ) : null}
          <button
            type="button"
            onClick={logout}
            disabled={controlsDisabled}
            className={`${actionClass} mt-4`}
          >
            {loggingOut ? 'Logging out…' : 'Log Out'}
          </button>
        </aside>

        <main id="main-content" tabIndex={-1} className="min-w-0">
          <header className="border-outline-dark border-b pb-4">
            <h1 className="font-body text-2xl font-bold text-white">
              Intake requests
            </h1>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="min-w-0 grow sm:max-w-md">
                <label
                  htmlFor="request-search"
                  className="mb-1 block text-sm font-semibold"
                >
                  Search loaded requests
                </label>
                <input
                  type="search"
                  id="request-search"
                  name="search"
                  autoComplete="off"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-describedby="request-search-scope"
                  className={`${inputClass} min-h-11`}
                />
              </div>
              <button
                type="button"
                onClick={refresh}
                aria-disabled={controlsDisabled}
                className={`${actionClass} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
              >
                Refresh list
              </button>
            </div>
            <p
              id="request-search-scope"
              className="text-muted-dark mt-2 text-sm"
            >
              Search includes assigned owners. Status counts cover all loaded requests.
              {nextCursor !== null && ' Load older requests to search further.'}
            </p>
            <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={needsReview} onChange={(event) => setNeedsReview(event.target.checked)} />
              Only open requests overdue or missing a review time
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={unanswered} onChange={(event) => setUnanswered(event.target.checked)} />
              Only open requests with no first reply recorded
            </label>
            <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(event) => {
              event.preventDefault()
              void lookupReceipt(String(new FormData(event.currentTarget).get('reference') ?? ''))
            }}>
              <label className="grid min-w-0 grow gap-1 text-sm font-semibold sm:max-w-md">
                Exact receipt reference
                <input name="reference" className={inputClass} autoComplete="off" spellCheck={false} maxLength={32} required />
              </label>
              <button type="submit" className={actionClass} disabled={controlsDisabled}>Find receipt</button>
            </form>
            <p role="status" className="text-muted-dark mt-2 text-sm">{receiptMessage}</p>
            {receiptResult && (
              <a className="text-accent-bright inline-block min-h-11 content-center text-sm underline underline-offset-4" href="#request-detail-title">Go to matching request</a>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {error}
              </p>
            )}
          </header>

          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <section aria-labelledby="request-list-title" className="min-w-0">
              <h2
                id="request-list-title"
                className="font-body text-lg font-semibold text-white"
              >
                Requests
              </h2>
              <p role="status" className="text-muted-dark mt-2 text-sm">
                {pendingLoad === 'initial'
                  ? 'Loading requests…'
                  : pendingLoad === 'refresh'
                    ? 'Refreshing requests…'
                    : pendingLoad === 'older'
                      ? 'Loading older requests…'
                      : matches.length
                        ? `${matches.length} of ${requests.length} loaded requests shown.`
                         : query || filter !== 'all'
                           ? 'No matches among loaded requests.'
                           : !error
                             ? 'No requests yet.'
                             : null}
              </p>
              {nextCursor !== null && (
                <button
                  id="load-older-requests"
                  type="button"
                  onClick={loadOlder}
                  aria-disabled={controlsDisabled}
                  aria-controls="request-results"
                  className={`${actionClass} mt-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
                >
                  Load older requests
                </button>
              )}
              {olderError && (
                <p role="alert" className="mt-2 text-sm text-red-300">
                  {olderError}
                </p>
              )}
              <ul
                id="request-results"
                aria-busy={pendingLoad !== null}
                className="mt-2 max-h-[28rem] space-y-2 overflow-y-auto p-1 xl:max-h-[calc(100dvh-12rem)]"
              >
                 {matches.map((request) => (
                  <li key={request.id}>
                    <button
                      type="button"
                      aria-pressed={request.id === selectedId}
                      onClick={() => {
                        setReceiptResult(null)
                        setReceiptMessage('')
                        setSelectedId(request.id)
                      }}
                      className="rounded-panel border-outline-dark aria-pressed:border-accent-bright block w-full min-w-0 border bg-slate-900 px-4 py-3 text-left wrap-anywhere hover:bg-slate-800 aria-pressed:bg-slate-800"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                        <span className="text-accent-bright font-semibold tabular-nums">
                          {request.reference}
                        </span>
                        <time
                          dateTime={request.createdAt}
                          className="text-muted-dark"
                        >
                          {formatDate(request.createdAt)}
                        </time>
                      </span>
                      <span className="mt-1 block font-semibold text-white">
                        {request.name || 'Name not provided'}
                      </span>
                      {request.company && (
                        <span className="text-muted-dark block text-sm">
                          {request.company}
                        </span>
                      )}
                      <span className="text-muted-dark mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className={badgeClass}>
                          {statusLabels[request.status]}
                        </span>
                        {requestTypeLabels[request.requestType]}
                      </span>
                      {request.status !== 'done' && <Assignment notes={request.notes} now={now} />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {selected ? (
              <RequestDetails
                key={selected.id}
                request={selected}
                draft={draft?.text ?? selected.notes}
                notesChanged={Boolean(draft && draft.notesVersion !== selected.notesVersion && draft.text !== selected.notes)}
                save={save?.id === selected.id ? save : null}
                disabled={controlsDisabled}
                onDraft={(text) => setDrafts((current) => {
                  const next = {...current}
                  if (text === selected.notes) delete next[selected.id]
                  else next[selected.id] = {text, notesVersion: current[selected.id]?.notesVersion ?? selected.notesVersion}
                  return next
                })}
                onUseLatest={() => setDrafts((current) => {
                  const existing = current[selected.id]
                  return existing ? {...current, [selected.id]: {...existing, notesVersion: selected.notesVersion}} : current
                })}
                onSave={(patch) => void saveRequest(selected.id, patch)}
              />
            ) : (
              <p className={`${cardClass} text-muted-dark`}>
                Select a request to review the message and manage its status and
                notes.
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

function Assignment({notes, now}: {notes: string; now: number}) {
  const saved = followUp(notes, now)
  return <span className="mt-2 block text-sm text-white">
    {saved ? (saved.overdue ? 'Overdue' : 'Due') + ' · ' + formatDate(saved.due, timestampFormat) + ' · ' + saved.owner
      : 'Eric (default) · Review time needed'}
    {!firstReply(notes) && <span className="block text-muted-dark">No first reply recorded</span>}
  </span>
}

function RequestDetails({
  request,
  draft,
  notesChanged,
  save,
  disabled,
  onDraft,
  onUseLatest,
  onSave,
}: {
  request: IntakeRequest
  draft: string
  notesChanged: boolean
  save: SaveState | null
  disabled: boolean
  onDraft: (value: string) => void
  onUseLatest: () => void
  onSave: (patch: RequestPatch) => void
}) {
  const statusFeedback = save?.field === 'status' ? save.phase : null
  const notesFeedback = save?.field === 'notes' ? save.phase : null
  const repliedAt = firstReply(draft)
  return (
    <section
      aria-labelledby="request-detail-title"
      className="min-w-0 space-y-4"
    >
      <header className="border-outline-dark border-b pb-4">
        <p className="text-accent-bright text-sm font-semibold tabular-nums">
          {request.reference}
        </p>
        <h2
          id="request-detail-title"
          tabIndex={-1}
          className="font-body mt-1 text-xl font-bold wrap-anywhere text-white"
        >
          {request.name || 'Name not provided'}
        </h2>
        {request.company && (
          <p className="text-muted-dark wrap-anywhere">{request.company}</p>
        )}
        <span className={`${badgeClass} mt-2`}>
          {requestTypeLabels[request.requestType]}
        </span>
        {request.status !== 'done' && request.alertState !== 'accepted' && (
          <p className="mt-3 rounded border border-amber-300/50 p-3 text-sm text-amber-100">
            {request.alertState === 'failed' ? 'Staff alert failed.' : 'Staff alert unconfirmed.'}
            {' '}The inquiry is saved. Check for an existing reply, then confirm the owner and review time below.
          </p>
        )}
        <dl className="text-muted-dark mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-white">Submitted</dt>
            <dd>
              <time dateTime={request.createdAt}>
                {formatDate(request.createdAt, timestampFormat)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-white">Updated</dt>
            <dd>
              <time dateTime={request.updatedAt}>
                {formatDate(request.updatedAt, timestampFormat)}
              </time>
            </dd>
          </div>
        </dl>
        <div className="mt-4 sm:max-w-52">
          <label
            htmlFor="request-status"
            className="mb-1 block text-sm font-semibold"
          >
            Status
          </label>
          <select
            id="request-status"
            name="status"
            value={request.status}
            disabled={disabled}
            onChange={(event) =>
              onSave({ status: event.target.value as IntakeStatus })
            }
            className={`${inputClass} min-h-11 scheme-dark`}
          >
            {statuses.filter((status) => status !== 'in_review' || request.status === status).map((status) => (
              <option value={status} key={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </div>
        <p role="status" className="text-muted-dark text-sm">
          {statusFeedback === 'pending'
            ? 'Saving status…'
            : statusFeedback === 'saved'
              ? 'Status saved.'
              : null}
        </p>
        {statusFeedback === 'error' && (
          <p role="alert" className="mt-2 text-sm text-red-300">
            Couldn’t confirm the status change. Refresh to check, then try
            again.
          </p>
        )}
      </header>

      <div className={cardClass}>
        <h3 className="font-body font-semibold text-white">Submitter</h3>
        <dl className="mt-3 space-y-2 text-sm wrap-anywhere">
          <div>
            <dt className="text-muted-dark">Name</dt>
            <dd>{request.name || 'Name not provided'}</dd>
          </div>
          <div>
            <dt className="text-muted-dark">Email</dt>
            <dd>{request.email}</dd>
          </div>
          {request.company && (
            <div>
              <dt className="text-muted-dark">Company</dt>
              <dd>{request.company}</dd>
            </div>
          )}
          {[
            ['Project type', serviceOffers.find(offer => offer.slug === request.projectType)?.title ?? (request.projectType === 'unsure' ? 'Help me choose' : request.projectType)],
            ['Budget', request.budgetRange === 'budget-set' ? 'Budget set' : request.budgetRange === 'flexible' ? 'Still planning' : request.budgetRange],
          ].map(([label, value]) => {
            const answer = value.trim()
            return answer && answer.toUpperCase() !== 'N/A' ? (
              <div key={label}>
                <dt className="text-muted-dark">{label}</dt>
                <dd>{answer}</dd>
              </div>
            ) : null
          })}
        </dl>
        <a
          href={`mailto:${encodeURIComponent(request.email).replace('%40', '@')}`}
          aria-label={`Email ${request.email}`}
          className={`${actionClass} mt-4`}
        >
          Email submitter
        </a>
      </div>

      <div className={cardClass}>
        <h3 className="font-body font-semibold text-white">Message</h3>
        <p className="mt-3 wrap-anywhere whitespace-pre-wrap">
          {request.message}
        </p>
      </div>

      <div className={cardClass}>
        <h3 className="font-body font-semibold text-white">Internal notes</h3>
        <p id="review-guidance" className="text-muted-dark mt-2 text-sm">
          Eric owns new requests. The first due time is the next weekday review at 9 a.m. or 3 p.m. Pacific.
          Keep the owner and due lines intact. To change them, update the draft and save notes.
          Record the next action below them. Log a reply only after you have sent it.
          A receipt or status change alone doesn’t count as a reply. Keep private project details in the portal.
        </p>
        <form className="mt-3 grid gap-2" onSubmit={(event) => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          const owner = String(fields.get('owner') ?? '').trim()
          const due = new Date(String(fields.get('due')))
          if (!owner || !Number.isFinite(+due)) return
          onDraft(assignFollowUp(draft, owner, due))
          document.getElementById('request-notes')?.focus()
        }}>
          <label className="grid gap-1 text-sm">Follow-up owner
            <input key={request.notesVersion} className={inputClass} name="owner" defaultValue={followUp(request.notes, 0)?.owner ?? 'Eric'} required pattern=".*\S.*" maxLength={80} disabled={disabled} />
          </label>
          <label className="grid gap-1 text-sm">Due in your local time (saved in UTC)
            <input className={inputClass} name="due" type="datetime-local" required disabled={disabled} />
          </label>
          <button className={actionClass} type="submit" disabled={disabled || notesChanged}>Add or replace assignment in draft</button>
        </form>
        {repliedAt ? (
          <p role="status" className="mt-3 text-sm">
            First reply{firstReply(request.notes) === repliedAt ? '' : ' (draft)'} · {formatDate(repliedAt, timestampFormat)}
          </p>
        ) : (
          <button type="button" className={actionClass + ' mt-3'} disabled={disabled || notesChanged}
            onClick={() => {
              onDraft(recordFirstReply(draft, new Date()))
              document.getElementById('request-notes')?.focus()
            }}>
            Add first reply time to draft (now)
          </button>
        )}
        <label
          htmlFor="request-notes"
          className="mt-3 mb-1 block text-sm font-semibold"
        >
          Notes
        </label>
        <textarea
          id="request-notes"
          name="notes"
          autoComplete="off"
          disabled={disabled}
          rows={5}
          maxLength={notesLimit}
          value={draft}
          aria-describedby="review-guidance request-notes-limit"
          onChange={(event) => onDraft(event.target.value)}
          className={`${inputClass} resize-y`}
        />
        <p id="request-notes-limit" className="text-muted-dark text-sm">
          Up to 5,000 characters. Save notes to keep changes. This sends no email.
        </p>
        {draft.length > notesLimit && <p role="alert">Shorten your notes by {draft.length - notesLimit} characters to save.</p>}
        {notesChanged && (
          <div className="mt-3 space-y-2">
            <p role="status">Someone changed the saved notes. Review the current notes before saving your draft.</p>
            <p className="wrap-anywhere whitespace-pre-wrap">{request.notes || 'The current notes are empty.'}</p>
            <button type="button" className={actionClass} onClick={onUseLatest} disabled={disabled}>
              Keep draft after review
            </button>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={actionClass}
            disabled={
              disabled || notesChanged || draft === request.notes || draft.length > notesLimit
            }
            onClick={() => onSave({ notes: draft })}
          >
            Save notes
          </button>
          <p role="status" className="text-muted-dark text-sm">
            {notesFeedback === 'pending'
              ? 'Saving notes…'
              : notesFeedback === 'saved'
                ? 'Notes saved.'
                : notesFeedback === 'conflict' && !notesChanged
                  ? 'The notes changed before saving. Refresh to check the current notes.'
                : null}
          </p>
        </div>
        {notesFeedback === 'error' && (
          <p role="alert" className="mt-2 text-sm text-red-300">
            Couldn’t confirm the save. Your draft is still here. Refresh to
            check, then try again.
          </p>
        )}
      </div>
    </section>
  )
}
