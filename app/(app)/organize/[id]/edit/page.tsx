import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { EventRecord } from '@/lib/types'
import EventForm from '@/components/events/EventForm'

export const dynamic = 'force-dynamic'

export default async function EditEventPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  // RLS already restricts to own events, but scope the query explicitly too.
  const { data } = await supabase
    .from('events')
    .select('*')
    .eq('id', params.id)
    .eq('organizer_id', user.id)
    .single()

  if (!data) notFound()

  return (
    <div className="max-w-lg mx-auto px-4 md:px-6 py-6">
      <Link
        href="/organize"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text mb-4"
      >
        <ArrowLeft size={16} /> Back
      </Link>
      <h1 className="text-2xl font-bold mb-6">Edit event</h1>
      <EventForm existing={data as EventRecord} />
    </div>
  )
}
