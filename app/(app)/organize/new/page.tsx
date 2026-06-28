import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import EventForm from '@/components/events/EventForm'

export default function NewEventPage() {
  return (
    <div className="max-w-lg mx-auto px-4 md:px-6 py-6">
      <Link
        href="/organize"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text mb-4"
      >
        <ArrowLeft size={16} /> Back
      </Link>
      <h1 className="text-2xl font-bold mb-1">List an event</h1>
      <p className="text-muted text-sm mb-6">
        Free to post. Preview before it goes live.
      </p>
      <EventForm />
    </div>
  )
}
