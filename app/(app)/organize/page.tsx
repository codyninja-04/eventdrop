import Link from 'next/link'
import { Plus, Eye, Bookmark, Pencil } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { EventRecord } from '@/lib/types'
import { formatEventWhen } from '@/lib/format'
import CategoryChip from '@/components/events/CategoryChip'

export const dynamic = 'force-dynamic'

const STATUS_STYLE: Record<string, string> = {
  published: 'bg-free/15 text-free',
  draft: 'bg-paid/15 text-paid',
  cancelled: 'bg-red-100 text-red-600',
  past: 'bg-border text-muted',
}

export default async function OrganizePage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('events')
    .select('*')
    .eq('organizer_id', user.id)
    .order('start_datetime', { ascending: false })
  const events = (data as EventRecord[]) ?? []

  const totalViews = events.reduce((s, e) => s + (e.views || 0), 0)
  const totalSaves = events.reduce((s, e) => s + (e.saves || 0), 0)

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-6">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="text-2xl font-bold">Your events</h1>
        <Link
          href="/organize/new"
          className="inline-flex items-center gap-1.5 bg-primary text-white px-4 py-2.5 rounded-xl font-semibold hover:opacity-90 transition"
        >
          <Plus size={18} /> List an event
        </Link>
      </div>
      <p className="text-muted text-sm mb-6">
        Free to list, no catch. Reach people who actually live nearby.
      </p>

      {events.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Stat label="Listings" value={events.length} />
          <Stat label="Total views" value={totalViews} icon={<Eye size={15} />} />
          <Stat label="Total saves" value={totalSaves} icon={<Bookmark size={15} />} />
        </div>
      )}

      {events.length === 0 ? (
        <div className="text-center py-20 bg-surface border border-border rounded-2xl">
          <p className="text-lg font-semibold mb-1">No listings yet</p>
          <p className="text-muted text-sm mb-4">
            Got a pop-up, a run, a talk, a market? Put it on the map.
          </p>
          <Link
            href="/organize/new"
            className="inline-flex items-center gap-1.5 bg-primary text-white px-5 py-2.5 rounded-xl font-semibold hover:opacity-90 transition"
          >
            <Plus size={18} /> Create your first listing
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((e) => (
            <div
              key={e.id}
              className="bg-surface border border-border rounded-xl p-4 flex items-center gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <CategoryChip category={e.category} size="sm" />
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      STATUS_STYLE[e.status] ?? 'bg-border text-muted'
                    }`}
                  >
                    {e.status}
                  </span>
                </div>
                <Link
                  href={`/events/${e.id}`}
                  className="font-semibold hover:text-primary transition line-clamp-1"
                >
                  {e.title}
                </Link>
                <p className="text-sm text-muted">
                  {formatEventWhen(e.start_datetime, e.end_datetime)}
                </p>
                <p className="text-xs text-muted mt-1 flex gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={12} /> {e.views}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bookmark size={12} /> {e.saves}
                  </span>
                </p>
              </div>
              <Link
                href={`/organize/${e.id}/edit`}
                className="shrink-0 inline-flex items-center gap-1.5 text-sm border border-border rounded-lg px-3 py-2 hover:border-primary transition"
              >
                <Pencil size={14} /> Edit
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon?: React.ReactNode
}) {
  return (
    <div className="bg-surface border border-border rounded-xl p-4">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted flex items-center gap-1 mt-0.5">
        {icon}
        {label}
      </div>
    </div>
  )
}
