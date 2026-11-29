import type { Metadata } from 'next'
import { connection } from 'next/server'
import InquiryGateway from '@/components/forms/inquiry-gateway'
import styles from './contact.module.css'

const bookingUrl = 'https://calendly.com/chromapages/new-meeting'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Tell Chromapages about your business, your website, and what you want to improve. Send an inquiry using the contact form.',
  alternates: { canonical: '/contact' },
}

export default async function ContactPage() {
  await connection()
  return (
    <div className={styles.page}>
      <InquiryGateway bookingUrl={bookingUrl} />
    </div>
  )
}
