import type { IntakeRequestType } from '@/types/intake'

export const inquiryTypes = {
  prospect: {
    label: 'Project inquiry',
    purpose: 'Start a new website or improve an existing one.',
    heading: 'Tell us about your project.',
    intro:
      'A few sentences about your business and what you want visitors to do are enough to start.',
    messageLabel: 'What would you like your website to do?',
    messageHelp:
      'Share what you want visitors to do. Include your current website address if you have one.',
    submitLabel: 'Send inquiry',
  },
  client: {
    label: 'Client support',
    purpose: 'Get help with a current project, update, or issue.',
    heading: 'Tell us what you need help with.',
    intro:
      'Share a few details about an update to your project or something that isn’t working as expected.',
    messageLabel: 'What do you need help with?',
    messageHelp:
      'Include the page address if relevant, what you expected, and what happened instead. Do not include passwords or payment details.',
    submitLabel: 'Send support request',
  },
  question: {
    label: 'General question',
    purpose: 'Ask about our services, process, or next steps.',
    heading: 'What would you like to know?',
    intro:
      'Ask about our services, how we work, or anything you’d like to clarify before getting started.',
    messageLabel: 'Your question',
    messageHelp:
      'Use at least 10 characters so we have enough context to respond.',
    submitLabel: 'Send question',
  },
} satisfies Record<
  IntakeRequestType,
  {
    label: string
    purpose: string
    heading: string
    intro: string
    messageLabel: string
    messageHelp: string
    submitLabel: string
  }
>
