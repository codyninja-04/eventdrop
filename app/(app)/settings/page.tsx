import { createClient } from '@/lib/supabase/server'
import type { UserPreferences } from '@/lib/types'
import PreferencesForm from '@/components/settings/PreferencesForm'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="max-w-lg mx-auto px-4 md:px-6 py-6">
      <h1 className="text-2xl font-bold mb-1">Settings</h1>
      <p className="text-muted text-sm mb-6">
        Tune what you see and how often we email you.
      </p>
      <PreferencesForm
        initial={(data as UserPreferences) ?? null}
        email={user.email ?? ''}
      />
    </div>
  )
}
