export const intakeStatuses = ['new', 'active', 'in_review', 'done'] as const
export const intakeRequestTypes = ['prospect', 'client', 'question'] as const
export const bookingStatuses = [
  'untracked',
  'not_booked',
  'booked',
  'rescheduling',
  'canceled',
] as const

export type IntakeStatus = (typeof intakeStatuses)[number]
export type IntakeRequestType = (typeof intakeRequestTypes)[number]
export type BookingStatus = (typeof bookingStatuses)[number]

export const notificationStatuses = [
  'pending',
  'captured',
  'accepted',
  'failed',
  'ambiguous',
  'unknown',
] as const
export type NotificationStatus = (typeof notificationStatuses)[number]
export type NotificationEvidence = {
  status: NotificationStatus
  recordedAt?: string
  httpStatus?: number
  captureRetries?: number
}

export type IntakeRequest = {
  id: string
  reference: string
  status: IntakeStatus
  requestType: IntakeRequestType
  name: string
  email: string
  company: string
  projectType: string
  budgetRange: string
  message: string
  notes: string
  createdAt: string
  updatedAt: string
  bookingStatus?: BookingStatus
  bookingNudgeEligible?: boolean
  notifications?: Record<'internal' | 'acknowledgment', NotificationEvidence>
}
