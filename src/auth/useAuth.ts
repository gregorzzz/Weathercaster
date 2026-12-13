import type { User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export interface Auth {
  /** undefined until we know whether someone is signed in. */
  user: User | null | undefined
  /** True after following a password reset link, until a new password is saved. */
  resettingPassword: boolean
  finishReset: () => void
}

export function useAuth(): Auth {
  const [user, setUser] = useState<User | null>()
  const [resettingPassword, setResettingPassword] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setResettingPassword(true)
      if (event === 'SIGNED_OUT') setResettingPassword(false)
      // Token refreshes send a new object for the same person; keep the old one to avoid reloading.
      setUser((current) => (current && current.id === session?.user.id ? current : (session?.user ?? null)))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return { user, resettingPassword, finishReset: () => setResettingPassword(false) }
}
