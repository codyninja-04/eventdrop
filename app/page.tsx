import Link from 'next/link'
import { MapPin, CalendarDays, Mail } from 'lucide-react'
import { CATEGORIES } from '@/lib/categories'

// Public landing page. Logged-in users still see this, but the nav nudges them
// straight to /discover. We do not redirect so the marketing page stays linkable.
export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="max-w-5xl mx-auto px-6 pt-6 flex items-center justify-between">
        <div className="text-primary font-bold tracking-widest uppercase text-sm">
          EventDrop
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/discover" className="text-muted hover:text-text transition">
            Browse events
          </Link>
          <Link
            href="/login"
            className="bg-surface border border-border px-4 py-2 rounded-lg font-medium hover:border-primary transition"
          >
            Log in
          </Link>
        </nav>
      </header>

      <section className="max-w-3xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-6">
          <MapPin size={14} /> Made for Singapore
        </div>
        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-5">
          The small things happening near you, before they sell out.
        </h1>
        <p className="text-muted text-lg mb-8 max-w-xl mx-auto">
          Free outdoor cinema nights, pop-up markets, community runs, library
          talks and indie art shows. The stuff the big ticketing sites never
          bother to list. Set your postcode, pick what you like, get one clean
          email a week.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            href="/signup"
            className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition"
          >
            Get my weekly drop
          </Link>
          <Link
            href="/discover"
            className="bg-surface border border-border px-6 py-3 rounded-xl font-semibold hover:border-primary transition"
          >
            Explore the map
          </Link>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-16">
        <div className="flex flex-wrap justify-center gap-2">
          {CATEGORIES.map((c) => (
            <span
              key={c.id}
              className="bg-surface border border-border rounded-full px-3 py-1.5 text-sm text-muted"
            >
              {c.emoji} {c.label}
            </span>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-4">
        <Feature
          icon={<MapPin className="text-primary" size={20} />}
          title="Near you, not generic"
          body="Everything is sorted by distance from your postcode. No more events on the other side of the island."
        />
        <Feature
          icon={<CalendarDays className="text-primary" size={20} />}
          title="Curated, not cluttered"
          body="Hand-picked community and pop-up events. No ads, no fake listings, no endless scroll."
        />
        <Feature
          icon={<Mail className="text-primary" size={20} />}
          title="One email a week"
          body="A short Friday digest of what is on near you over the weekend and the week ahead. Unsubscribe anytime."
        />
      </section>

      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-muted">
          <div>EventDrop · Singapore</div>
          <div className="flex gap-4">
            <Link href="/discover" className="hover:text-text transition">
              Browse
            </Link>
            <Link href="/organize/new" className="hover:text-text transition">
              List an event
            </Link>
            <Link href="/login" className="hover:text-text transition">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode
  title: string
  body: string
}) {
  return (
    <div className="bg-surface border border-border rounded-2xl p-5">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-semibold mb-1">{title}</h3>
      <p className="text-muted text-sm leading-relaxed">{body}</p>
    </div>
  )
}
