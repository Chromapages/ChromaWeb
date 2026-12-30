'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import Image from 'next/image'
import type { IntakeRequest as ContactRequest, IntakeRequestType, IntakeStatus } from '@/types/intake'
import { serviceOffers } from '@/lib/service-offers'
import { StaffShell, StaffSignInForm, StaffTitle } from './StaffForms'
import { StaffNavigation } from './StaffNavigation'
import { firstReply, followUp, followUpFields, followUpNotes } from './follow-up'
import type { FollowUpFields } from './follow-up'
import styles from './Inbox.module.css'

const statusLabels = {
  new: 'New',
  active: 'In progress',
  waiting_for_client: 'Waiting for client',
  done: 'Completed',
  in_review: 'In review (legacy)',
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
type Draft = { fields: FollowUpFields; original: string; notesVersion: string }
type Lock = 'expired' | 'verification_required' | 'denied' | 'limited' | 'unavailable'
type SaveField = 'status' | 'notes'
type SavePhase = 'pending' | 'saved' | 'error' | 'conflict'
type SaveFeedback = Partial<Record<SaveField, SavePhase>>
type Filter = 'all' | IntakeStatus
type Queue = 'all' | 'review' | 'unanswered'
type ReturnPoint = { top: number; rowIndex: number; triggerId: string }
type ListLoad = 'initial' | 'refresh' | 'older'

type ListLoadOptions = {
  mode: ListLoad
  cursor?: string
  pages?: number
  selectedId?: string | null
  signal?: AbortSignal
}

const statuses = Object.keys(statusLabels) as IntakeStatus[]
const queues = { all: 'All', review: 'Needs review', unanswered: 'No reply logged' } as const
const desktopLayout = '(min-width: 941px)'
const notesLimit = 5000
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const timestampFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const recentTimeFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})
const actionClass =
  'inline-flex min-h-11 items-center justify-center rounded-functional border border-muted-dark px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60'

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
  const [queue, setQueue] = useState<Queue>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [returnedFrom, setReturnedFrom] = useState<ReturnPoint | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [receiptResult, setReceiptResult] = useState<IntakeRequest | null>(null)
  const [receiptMessage, setReceiptMessage] = useState('')
  const receiptReference = useRef<string | null>(null)
  const [lookingUpReceipt, setLookingUpReceipt] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [saves, setSaves] = useState<Record<string, SaveFeedback>>({})
  const [loggingOut, setLoggingOut] = useState(false)
  const [lock, setLock] = useState<Lock | null>(null)
  const [checking, setChecking] = useState(false)
  const busy = useRef(false)
  const pagesLoaded = useRef(0)
  const dataScope = useRef(0)
  const inbox = useRef<HTMLDivElement>(null)
  const queuePane = useRef<HTMLElement>(null)
  const detailTitle = useRef<HTMLHeadingElement>(null)
  const returnPoint = useRef<ReturnPoint | null>(null)
  const pendingFocus = useRef<'detail' | 'queue' | null>(null)
  const historyEntry = useRef<string | null>(null)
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
    setSaves({})
    setSearch('')
    setReceiptResult(null)
    setReceiptMessage('')
    setLookingUpReceipt(false)
    if (reason === 'denied') {
      setDrafts({})
      setSelectedId(null)
      setDetailOpen(false)
      receiptReference.current = null
    }
  }, [])

  const confirmRefreshedRows = useCallback((rows: Map<string, IntakeRequest>) => {
    setDrafts((current) => {
      const confirmed = Object.keys(current).filter((id) => {
        const draft = current[id]
        return rows.get(id)?.notes === followUpNotes(draft.fields, draft.original)
      })
      if (!confirmed.length) return current
      const next = {...current}
      for (const id of confirmed) delete next[id]
      return next
    })
    setSaves((current) => {
      const refreshed = Object.keys(current).filter((id) => rows.has(id) &&
        (current[id].notes === 'error' || current[id].status === 'error'))
      if (!refreshed.length) return current
      const next = {...current}
      for (const id of refreshed) {
        next[id] = {...current[id]}
        if (next[id].notes === 'error') delete next[id].notes
        if (next[id].status === 'error') delete next[id].status
      }
      return next
    })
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
        confirmRefreshedRows(fetched)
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
    [accountId, confirmRefreshedRows, lockInbox]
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

  const fetchReceipt = useCallback(async (reference: string) => {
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
  }, [accountId, lockInbox])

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
        await loadRequests({ mode: 'refresh', pages: pagesLoaded.current || 1, selectedId, signal: controller.signal })
        if (!controller.signal.aborted && receiptReference.current) {
          const result = await fetchReceipt(receiptReference.current)
          if (result !== undefined && !controller.signal.aborted) {
            setReceiptResult(result)
            if (!result) setReceiptMessage('This inquiry is no longer available.')
          }
        }
      }
    } catch {
      if (!controller.signal.aborted) lockInbox('unavailable')
    } finally {
      if (checkInFlight.current === controller) {
        checkInFlight.current = null
        if (!controller.signal.aborted) setChecking(false)
      }
    }
  }, [accountId, fetchReceipt, loadRequests, lockInbox, selectedId])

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
    setDetailOpen(false)
    receiptReference.current = null
  }, [])

  useEffect(() => {
    const restoreView = (event: PopStateEvent) => {
      if (!historyEntry.current) return
      const goingForward = event.state?.staffInboxDetail === historyEntry.current
      pendingFocus.current = goingForward ? 'detail' : 'queue'
      setDetailOpen(goingForward)
      setReturnedFrom(goingForward ? null : returnPoint.current)
    }
    window.addEventListener('popstate', restoreView)
    return () => window.removeEventListener('popstate', restoreView)
  }, [])

  function openDetail(triggerId: string, rowIndex = -1) {
    if (!window.matchMedia(desktopLayout).matches) {
      returnPoint.current = { top: window.scrollY, rowIndex, triggerId }
      const entry = String(performance.now())
      historyEntry.current = entry
      window.history.pushState({ staffInboxDetail: entry }, '')
    }
    pendingFocus.current = 'detail'
    setDetailOpen(true)
    setReturnedFrom(null)
  }

  function returnToQueue() {
    if (historyEntry.current && window.history.state?.staffInboxDetail === historyEntry.current) {
      window.history.back()
    } else {
      pendingFocus.current = 'queue'
      setDetailOpen(false)
      setReturnedFrom(returnPoint.current)
    }
  }

  function refresh() {
    if (busy.current || pendingLoad !== null) return
    const currentSelection = requests.some((row) => row.id === selectedId)
      ? selectedId
      : null
    busy.current = true
    setPendingLoad('refresh')
    setError(null)
    setOlderError(null)
    const refreshList = loadRequests({
      mode: 'refresh',
      pages: pagesLoaded.current,
      selectedId: currentSelection,
    })
    const reference = receiptReference.current
    const scope = dataScope.current
    void refreshList.then(async () => {
      if (!reference || scope !== dataScope.current) return
      try {
        const latest = await fetchReceipt(reference)
        if (latest === undefined) return
        setReceiptResult(latest)
        if (!latest) {
          setReceiptMessage('This inquiry is no longer available.')
          return
        }
        confirmRefreshedRows(new Map([[latest.id, latest]]))
      } catch {
        if (scope === dataScope.current) setError('Couldn’t refresh the selected receipt. Try refreshing again.')
      }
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

  async function lookupReceipt(reference: string) {
    if (busy.current || pendingLoad !== null || checking) return
    busy.current = true
    const scope = dataScope.current
    setLookingUpReceipt(true)
    setReceiptMessage('Looking up receipt…')
    try {
      const result = await fetchReceipt(reference)
      if (result === undefined) return
      if (result) {
        receiptReference.current = result.reference
        setReceiptResult(result)
        setSelectedId(null)
        openDetail('find-receipt')
      }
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
    const setPhase = (phase: SavePhase) => setSaves((current) => ({
      ...current, [id]: {...current[id], [field]: phase},
    }))
    setPhase('pending')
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
        setPhase('conflict')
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
          const draft = current[id]
          if (!draft || followUpNotes(draft.fields, draft.original) !== patch.notes) return current
          const next = { ...current }
          delete next[id]
          return next
        })
      }
      setPhase('saved')
    } catch {
      if (scope === dataScope.current) setPhase('error')
    } finally {
      busy.current = false
    }
  }

  const counts = { all: 0, review: 0, unanswered: 0 }
  const query = search.trim().toLowerCase()
  const matches: IntakeRequest[] = []
  for (const request of requests) {
    const assignment = followUp(request.notes, now)
    const needsReview = request.status !== 'done' && (!assignment || assignment.overdue)
    const unanswered = request.status !== 'done' && !firstReply(request.notes)
    if (filter !== 'all' && request.status !== filter) continue
    if (query && ![
      request.reference, request.name, request.email, request.company, request.requestType,
      requestTypeLabels[request.requestType], assignment?.owner ?? 'Eric', request.message,
    ].some((value) => value.toLowerCase().includes(query))) continue

    counts.all++
    if (needsReview) counts.review++
    if (unanswered) counts.unanswered++
    if (queue === 'review' && !needsReview || queue === 'unanswered' && !unanswered) continue
    matches.push(request)
  }
  const selected = receiptResult ?? requests.find((row) => row.id === selectedId) ??
    (detailOpen ? null : matches[0] ?? null)
  const saving = Object.values(saves).some(({notes, status}) => notes === 'pending' || status === 'pending')
  const controlsDisabled = pendingLoad !== null || saving || loggingOut || checking || lookingUpReceipt
  const draft = selected ? drafts[selected.id] : undefined
  const rowLeftView = returnedFrom && returnedFrom.rowIndex >= 0 &&
    !matches.some((row) => `request-row-${row.id}` === returnedFrom.triggerId)

  useLayoutEffect(() => {
    if (checking || lock || !pendingFocus.current) return
    if (pendingFocus.current === 'detail') {
      const title = detailTitle.current
      if (!title || !title.getClientRects().length) return
      pendingFocus.current = null
      title.focus({ preventScroll: true })
      if (!window.matchMedia(desktopLayout).matches) window.scrollTo({ top: 0, behavior: 'instant' })
      else title.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return
    }

    pendingFocus.current = null
    const point = returnPoint.current
    const opener = point ? document.getElementById(point.triggerId) : null
    const nextRow = point && point.rowIndex >= 0
      ? queuePane.current?.querySelectorAll<HTMLButtonElement>('button[data-request-row]')[
        Math.min(point.rowIndex, matches.length - 1)
      ]
      : null
    const next = opener ?? nextRow ?? document.getElementById('request-search')
    next?.focus({ preventScroll: true })
    if (point) {
      window.scrollTo({ top: point.top, behavior: 'instant' })
      if (!opener) next?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
  }, [checking, detailOpen, lock, matches.length, selected?.id])

  function resetSelection() {
    if (window.matchMedia(desktopLayout).matches) {
      receiptReference.current = null
      setReceiptResult(null)
      setSelectedId(null)
      setDetailOpen(false)
    }
    setReturnedFrom(null)
  }

  if (lock === 'expired' || lock === 'verification_required') {
    return <StaffSignInForm initial={{kind: 'sign-in'}} onComplete={resume} onCancel={cancel}
      lockedMessage={`${lockMessages[lock]}${dirty ? ' Unsaved follow-up is held in this tab for this account.' : ''}`} />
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
    <div ref={inbox} inert={checking || loggingOut} className={styles.inbox}>
      <header className={styles.masthead}>
        <Image src="/brand/staff-sign-in-wordmark.webp" alt="ChromaPages" width={149} height={24} />
        <span className={styles.workspace}>Staff workspace</span>
        <div className={styles.mastheadActions}>
          {showClientProjects && <a className={styles.textAction} href="/portal-admin/clients">Client projects</a>}
          <button type="button" className={styles.textAction} onClick={logout} disabled={controlsDisabled}>
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className={styles.split} data-detail={detailOpen || undefined}>
        <section ref={queuePane} aria-labelledby="request-list-title" className={styles.queue}>
          <div className={styles.tools}>
            <div className={styles.between}>
              <h1 id="request-list-title">Contact inbox</h1>
              <button type="button" id="find-receipt" className={styles.textAction}
                aria-expanded={receiptOpen} aria-controls="receipt-lookup"
                onClick={() => setReceiptOpen(!receiptOpen)}>
                <Icon name="receipt" /> Find receipt
              </button>
            </div>
            <form id="receipt-lookup" hidden={!receiptOpen} className={styles.disclosure} onSubmit={(event) => {
              event.preventDefault()
              void lookupReceipt(String(new FormData(event.currentTarget).get('reference') ?? ''))
            }}>
              <label htmlFor="receipt-reference">Exact receipt reference</label>
              <div className={styles.search}>
                <input id="receipt-reference" name="reference" autoComplete="off" spellCheck={false}
                  placeholder="e.g. REQ-10235" maxLength={32} required aria-describedby="receipt-scope" />
                <button type="submit" className={styles.primary} disabled={controlsDisabled}>Find</button>
              </div>
              <p id="receipt-scope" className={styles.muted}>Finds older inquiries too.</p>
              <p role="status">{receiptMessage}</p>
            </form>

            <div className={styles.search}>
              <label className={styles.searchBox}>
                <span>Search loaded requests</span>
                <Icon name="search" />
                <input type="search" id="request-search" name="search" autoComplete="off"
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); resetSelection() }} />
              </label>
              <button type="button" className={styles.secondary} aria-expanded={filtersOpen}
                aria-controls="inbox-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
                <Icon name="filters" /> Filters{filter !== 'all' && ' (1)'}
              </button>
            </div>
            <div id="inbox-filters" hidden={!filtersOpen} className={styles.disclosure}>
              <label htmlFor="inbox-status-filter">Request status</label>
              <select id="inbox-status-filter" name="status-filter" value={filter} onChange={(event) => {
                setFilter(event.target.value as Filter)
                resetSelection()
              }}>
                <option value="all">Any status</option>
                {statuses.filter((status) => status !== 'in_review' || filter === status ||
                  requests.some((request) => request.status === status)).map((status) => (
                  <option value={status} key={status}>{statusLabels[status]}</option>
                ))}
              </select>
            </div>
            <div className={styles.tabs} role="group" aria-label="Inbox views">
              {(Object.keys(queues) as Queue[]).map((value) => (
                <button type="button" key={value} aria-pressed={queue === value} onClick={() => {
                  setQueue(value)
                  resetSelection()
                }}>
                  {queues[value]} <span className={styles.count}>{counts[value]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.countBar}>
            <p role="status">
              {pendingLoad === 'initial' ? 'Loading requests…'
                : pendingLoad === 'refresh' ? 'Refreshing requests…'
                  : pendingLoad === 'older' ? 'Loading older requests…'
                    : `${matches.length} of ${requests.length} loaded`}
            </p>
            <button type="button" className={styles.textAction} onClick={refresh} aria-disabled={controlsDisabled}>
              <Icon name="refresh" /> Refresh
            </button>
          </div>
          <p role="status" className={rowLeftView ? styles.queueMessage : 'sr-only'}>
            {rowLeftView ? 'The request is no longer in this view.' : null}
          </p>
          {error && <p role="alert" className={styles.queueMessage}>{error}</p>}
          {!pendingLoad && !error && !matches.length && (
            <p className={styles.queueMessage}>
              {search || filter !== 'all' || queue !== 'all'
                ? 'No matches among loaded requests.'
                : 'No requests yet.'}
            </p>
          )}

          <ul id="request-results" aria-busy={pendingLoad !== null}>
            {matches.map((request, index) => (
              <li key={request.id}>
                <button type="button" id={`request-row-${request.id}`} data-request-row=""
                  aria-current={selected?.id === request.id || undefined}
                  className={styles.row}
                  onClick={(event) => {
                    receiptReference.current = null
                    setReceiptResult(null)
                    setReceiptMessage('')
                    setSelectedId(request.id)
                    openDetail(event.currentTarget.id, index)
                  }}>
                  <Avatar name={request.name} />
                  <span className={styles.rowBody}>
                    <span className={styles.rowLine}>
                      <strong>{request.name || 'Name not provided'}</strong>
                      <span className={styles.reference} translate="no">{request.reference}</span>
                    </span>
                    <span className={styles.muted}>
                      {request.company && `${request.company} · `}{requestTypeLabels[request.requestType]}
                    </span>
                    <span className={styles.rowLine}>
                      <span className={styles.badge} data-status={request.status}>{statusLabels[request.status]}</span>
                      <span className={styles.muted}>{firstReply(request.notes) ? 'Reply logged' : 'No reply logged'}</span>
                    </span>
                    {request.status !== 'done' && <Assignment notes={request.notes} now={now} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {nextCursor !== null && (
            <div className={styles.queueMessage}>
              <button id="load-older-requests" type="button" onClick={loadOlder}
                aria-disabled={controlsDisabled} aria-controls="request-results" className={styles.secondary}>
                Load older requests
              </button>
              {olderError && <p role="alert">{olderError}</p>}
            </div>
          )}
        </section>

        <div className={styles.reader}>
          {selected ? (
            <RequestDetails
              key={selected.id}
              titleRef={detailTitle}
              request={selected}
              draft={draft}
              now={now}
              feedback={saves[selected.id]}
              disabled={controlsDisabled}
              onBack={returnToQueue}
              onRefresh={refresh}
              onDraft={(fields) => setDrafts((current) => {
                const next = {...current}
                const previous = current[selected.id]
                const original = previous?.original ?? selected.notes
                const notesVersion = previous?.notesVersion ?? selected.notesVersion
                if (notesVersion === selected.notesVersion && followUpNotes(fields, original) === selected.notes) {
                  delete next[selected.id]
                } else {
                  next[selected.id] = { fields, original, notesVersion }
                }
                return next
              })}
              onUseLatest={() => setDrafts((current) => {
                const existing = current[selected.id]
                if (!existing) return current
                const fields = {...existing.fields, repliedAt: firstReply(selected.notes) ?? existing.fields.repliedAt}
                return {...current, [selected.id]: { fields, original: selected.notes, notesVersion: selected.notesVersion }}
              })}
              onSave={(patch) => void saveRequest(selected.id, patch)}
              error={error}
            />
          ) : (
            <div className={styles.readerEmpty}>
              <button type="button" className={`${styles.textAction} ${styles.back}`} onClick={returnToQueue}>
                <Icon name="back" /> Inbox
              </button>
              <p>{receiptMessage || 'Select a request to read the message and manage follow-up.'}</p>
            </div>
          )}
        </div>
      </main>
      <StaffNavigation section="inbox" showClientProjects={showClientProjects}
        onInbox={detailOpen ? returnToQueue : undefined} />
    </div>
  )
}

const iconPaths = {
  logout: 'M10 17l5-5-5-5m4 5H3m12-9h6v18h-6',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6',
  search: 'M21 21l-5-5m2-4a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  filters: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm4 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  refresh: 'M20 7v5h-5M4 17v-5h5m-4 0a7 7 0 0 1 12-5l3 5m-1 0a7 7 0 0 1-12 5l-3-5',
  clock: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  back: 'M20 12H4m7-7-7 7 7 7',
  mail: 'M3 5h18v14H3V5Zm0 2 9 6 9-6',
}

function Icon({name}: {name: keyof typeof iconPaths}) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={iconPaths[name]} />
  </svg>
}

function Avatar({name}: {name: string}) {
  const initials = name.trim().split(/\s+/u).slice(0, 2).map((part) => Array.from(part)[0] ?? '').join('')
  return <span aria-hidden="true" className={styles.avatar} data-tone={(initials.codePointAt(0) ?? 0) % 4}>
    {initials.toLocaleUpperCase() || '–'}
  </span>
}

function Assignment({notes, now}: {notes: string; now: number}) {
  const saved = followUp(notes, now)
  return (
    <span className={styles.assignment}>
      <Icon name="clock" />
      <span>
        {saved ? (
          <>
            <span className={saved.overdue ? styles.warningText : undefined}>
              {saved.overdue ? 'Overdue · ' : 'Due '}
              <time dateTime={saved.due}>
                {formatDate(saved.due, new Date(saved.due).getFullYear() === new Date(now).getFullYear()
                  ? recentTimeFormat : timestampFormat)}
              </time>
            </span>
            {' · '}{saved.owner}
          </>
        ) : (
          <><span className={styles.warningText}>Review time needed</span> · Eric (default)</>
        )}
      </span>
    </span>
  )
}

function RequestDetails({
  request, titleRef, draft, now, feedback, disabled, onBack, onRefresh, onDraft, onUseLatest, onSave, error,
}: {
  request: IntakeRequest
  titleRef: Ref<HTMLHeadingElement>
  draft: Draft | undefined
  now: number
  feedback: SaveFeedback | undefined
  disabled: boolean
  onBack: () => void
  onRefresh: () => void
  onDraft: (fields: FollowUpFields) => void
  onUseLatest: () => void
  onSave: (patch: RequestPatch) => void
  error: string | null
}) {
  const fields = draft?.fields ?? followUpFields(request.notes)
  const notes = followUpNotes(fields, draft?.original ?? request.notes)
  const excessCharacters = Math.max(0, (notes?.length ?? 0) - notesLimit)
  const notesChanged = Boolean(draft && draft.notesVersion !== request.notesVersion && notes !== request.notes)
  const statusFeedback = feedback?.status
  const notesFeedback = feedback?.notes
  const [confirmReply, setConfirmReply] = useState(false)
  const [followUpError, setFollowUpError] = useState('')
  const savedReply = firstReply(request.notes)
  const submittedAnswers = [
    ['Project type', serviceOffers.find(offer => offer.slug === request.projectType)?.title ??
      (request.projectType === 'unsure' ? 'Help me choose' : request.projectType)],
    ['Budget', request.budgetRange === 'budget-set' ? 'Budget set' : request.budgetRange === 'flexible'
      ? 'Still planning' : request.budgetRange],
  ].filter(([, value]) => value.trim() && value.trim().toUpperCase() !== 'N/A')

  return (
    <section aria-labelledby="request-detail-title" className={styles.detail}>
      <div className={styles.crumb}>
        <button type="button" className={`${styles.textAction} ${styles.back}`} onClick={onBack}>
          <Icon name="back" /> Inbox
        </button>
        <span><span translate="no">{request.reference}</span> · {requestTypeLabels[request.requestType]}</span>
        <time dateTime={request.createdAt}>{formatDate(request.createdAt, timestampFormat)}</time>
      </div>
      <div className={styles.sheet}>
        <header className={styles.requestHead}>
          <div className={styles.identity}>
            <Avatar name={request.name} />
            <div>
              <h2 id="request-detail-title" ref={titleRef} tabIndex={-1}>{request.name || 'Name not provided'}</h2>
              {request.company && <p className={styles.muted}>{request.company}</p>}
            </div>
          </div>
          <label className={styles.statusSelect}>
            <span className="sr-only">Request status</span>
            <select name="status" value={request.status} disabled={disabled}
              onChange={(event) => onSave({ status: event.target.value as IntakeStatus })}>
              {statuses.filter((value) => value !== 'in_review' || request.status === value).map((status) => (
                <option value={status} key={status}>{statusLabels[status]}</option>
              ))}
            </select>
          </label>
          <div className={styles.contact}>
            <span>{request.email}</span>
            <a className={styles.secondary} href={`mailto:${encodeURIComponent(request.email).replace('%40', '@')}`}>
              <Icon name="mail" /> Open email app
            </a>
          </div>
          <p role="status" className={styles.muted}>
            {statusFeedback === 'pending' ? 'Saving status…'
              : statusFeedback === 'saved' ? 'Status saved.' : 'Status saves immediately.'}
          </p>
          {statusFeedback === 'error' && (
            <div className={styles.alert}>
              <p role="alert">Couldn’t confirm the status change. Refresh the request before trying again.</p>
              <button type="button" className={styles.textAction} onClick={onRefresh} disabled={disabled}>Refresh request</button>
            </div>
          )}
        </header>

        <section className={styles.detailSection}>
          <div className={styles.between}>
            <h3>Message</h3>
            <span className={styles.muted}>{savedReply ? 'First reply logged' : 'No first reply logged'}</span>
          </div>
          <p className={styles.message}>{request.message}</p>
          {request.status !== 'done' && request.alertState !== 'accepted' && (
            <p className={styles.alert}>
              {request.alertState === 'failed' ? 'Staff alert failed.' : 'Staff alert unconfirmed.'}
              {' '}The inquiry is saved. Check for an existing reply and confirm who will follow up.
            </p>
          )}
        </section>

        <section className={styles.detailSection}>
          <div className={styles.between}>
            <h3>Follow-up</h3>
            {request.status !== 'done' && <Assignment notes={request.notes} now={now} />}
          </div>
          <form className={styles.followUp} onSubmit={(event) => {
            event.preventDefault()
            if (disabled || !draft || notesChanged || notes === request.notes || notesFeedback === 'error') return
            if (notes === null) {
              setFollowUpError('Check the owner and local review time. Use the follow-up controls for assignments and reply times.')
              return
            }
            if (notes.length <= notesLimit) {
              setFollowUpError('')
              onSave({ notes })
            }
          }}>
            <div className={styles.fields}>
              <label>
                Owner
                <input name="owner" value={fields.owner} autoComplete="off" maxLength={80}
                  required disabled={disabled} onChange={(event) => {
                    setFollowUpError('')
                    onDraft({...fields, owner: event.target.value})
                  }} />
              </label>
              <label>
                Review time · local
                <input name="due" type="datetime-local" value={fields.reviewTime} max="9999-12-31T23:59"
                  required={Boolean(followUp(request.notes, 0)) || fields.owner.trim() !== 'Eric'}
                  disabled={disabled} onChange={(event) => {
                    setFollowUpError('')
                    onDraft({...fields, reviewTime: event.target.value})
                  }} />
              </label>
            </div>

            <label htmlFor="request-notes">Internal notes</label>
            <textarea id="request-notes" name="notes" autoComplete="off" rows={4} disabled={disabled}
              value={fields.notes} aria-describedby="request-notes-limit" onChange={(event) => {
                setFollowUpError('')
                onDraft({...fields, notes: event.target.value})
              }} />
            <p id="request-notes-limit" className={styles.muted}>
              Owner, review time, reply log and notes share a 5,000-character limit. Saving sends no email.
            </p>
            {excessCharacters > 0 && (
              <p role="alert" className={styles.warningText}>
                Shorten this draft by {excessCharacters} {excessCharacters === 1 ? 'character' : 'characters'} to save.
              </p>
            )}

            {fields.repliedAt ? (
              <div className={styles.between}>
                <p id="draft-reply-status" role="status" tabIndex={-1}>
                  First reply {savedReply === fields.repliedAt ? 'logged' : 'in draft'} ·{' '}
                  <time dateTime={fields.repliedAt}>{formatDate(fields.repliedAt, timestampFormat)}</time>
                </p>
                {!savedReply && <button type="button" className={styles.textAction} disabled={disabled}
                  onClick={() => onDraft({...fields, repliedAt: null})}>Remove draft reply</button>}
              </div>
            ) : (
              <div className={styles.reply}>
                <button type="button" className={styles.secondary} aria-expanded={confirmReply}
                  aria-controls="confirm-first-reply" disabled={disabled} onClick={() => setConfirmReply(!confirmReply)}>
                  Log first reply
                </button>
                <div id="confirm-first-reply" hidden={!confirmReply}>
                  <p>Confirm only after the reply has been sent. This records the current time in your draft.</p>
                  <button type="button" className={styles.textAction} disabled={disabled} onClick={() => {
                    onDraft({...fields, repliedAt: new Date().toISOString()})
                    setConfirmReply(false)
                    requestAnimationFrame(() => document.getElementById('draft-reply-status')?.focus())
                  }}>I sent the first reply</button>
                </div>
              </div>
            )}

            {notesChanged && (
              <div className={styles.alert}>
                <p role="status">Someone changed the saved follow-up. Review the latest saved text before keeping your draft.</p>
                <pre className={styles.message}>{request.notes || 'There are no saved notes.'}</pre>
                <button type="button" className={styles.secondary} onClick={onUseLatest} disabled={disabled}>
                  Keep draft after review
                </button>
              </div>
            )}
            {notesFeedback === 'error' && (
              <div className={styles.alert}>
                <p role="alert">Couldn’t confirm the save. Your draft is still here. Refresh the request to check before retrying.</p>
                <button type="button" className={styles.textAction} onClick={onRefresh} disabled={disabled}>Refresh request</button>
              </div>
            )}
            {followUpError && <p role="alert" className={styles.warningText}>{followUpError}</p>}
            {error && <p role="alert" className={styles.warningText}>{error}</p>}
            <div className={styles.between}>
              <button type="submit" id="save-follow-up" className={styles.primary}
                disabled={disabled || !draft || notesChanged || notes === request.notes ||
                  (notes !== null && notes.length > notesLimit) || notesFeedback === 'error'}>
                Save follow-up
              </button>
              <p role="status" className={styles.muted}>
                {notesFeedback === 'pending' ? 'Saving follow-up…'
                  : draft ? 'Unsaved draft'
                    : notesFeedback === 'saved' ? 'Follow-up saved.' : null}
              </p>
            </div>
          </form>
        </section>

        <section className={styles.detailSection}>
          <h3>Request details</h3>
          <dl className={styles.fields}>
            <div><dt>Submitted</dt><dd><time dateTime={request.createdAt}>{formatDate(request.createdAt, timestampFormat)}</time></dd></div>
            <div><dt>Updated</dt><dd><time dateTime={request.updatedAt}>{formatDate(request.updatedAt, timestampFormat)}</time></dd></div>
            {submittedAnswers.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      </div>
    </section>
  )
}
