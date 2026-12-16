import {retiredOfferSlugs, serviceSlugs} from "@/lib/service-offers"

// Keep older In Review records distinct from explicit client waits.
export const intakeStatuses = ['new', 'active', 'waiting_for_client', 'done', 'in_review'] as const
export const intakeRequestTypes = ['prospect', 'client', 'question'] as const
// Keep old values valid and unchanged so a retry can match its original saved inquiry.
export const projectFitServices = [
  ...serviceSlugs,
  ...retiredOfferSlugs,
  'unsure',
] as const

export type IntakeStatus = (typeof intakeStatuses)[number]
export type IntakeRequestType = (typeof intakeRequestTypes)[number]
export type ProjectFitService = (typeof projectFitServices)[number]

export type IntakeRequest = {
  id: string
  reference: string
  status: IntakeStatus
  alertState?: "claimed" | "accepted" | "failed" | null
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
}
