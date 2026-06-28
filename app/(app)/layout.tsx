import { createClient } from '@/lib/supabase/server'
import Nav from '@/components/Nav'

// Shared chrome for the in-app pages. Discover and event detail are public, so
// we do not gate here — the middleware handles redirecting the private routes.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen flex">
      <Nav signedIn={!!user} />
      <main className="flex-1 min-w-0 pb-24 md:pb-0">{children}</main>
    </div>
  )
}
