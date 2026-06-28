'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Compass, Bookmark, PlusCircle, Settings, LogIn, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const links = [
  { href: '/discover', label: 'Discover', icon: Compass },
  { href: '/saved', label: 'Saved', icon: Bookmark },
  { href: '/organize', label: 'Organize', icon: PlusCircle },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function Nav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + '/')
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  // Logged-out visitors can browse Discover; everything else nudges to login.
  const visibleLinks = signedIn ? links : links.filter((l) => l.href === '/discover')

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 border-r border-border bg-surface h-screen sticky top-0 px-3 py-5">
        <Link
          href="/"
          className="text-primary font-bold tracking-widest uppercase text-sm px-3 mb-6"
        >
          EventDrop
        </Link>
        <nav className="flex-1 space-y-1">
          {visibleLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                isActive(href)
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted hover:text-text hover:bg-bg'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        {signedIn ? (
          <button
            onClick={signOut}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted hover:text-primary transition"
          >
            <LogOut size={18} />
            Sign out
          </button>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted hover:text-primary transition"
          >
            <LogIn size={18} />
            Log in
          </Link>
        )}
      </aside>

      {/* Mobile bottom bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border flex justify-around py-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
        {(signedIn
          ? links
          : [...links.filter((l) => l.href === '/discover'), { href: '/login', label: 'Log in', icon: LogIn }]
        ).map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-0.5 text-[10px] px-2 ${
              isActive(href) ? 'text-primary' : 'text-muted'
            }`}
          >
            <Icon size={20} />
            {label}
          </Link>
        ))}
      </nav>
    </>
  )
}
