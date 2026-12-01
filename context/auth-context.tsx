import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { supabase } from '../src/lib/supabase'
import type { Session } from '@supabase/supabase-js'

export type AuthUser = {
  id: string
  email: string
  name: string
  picture?: string
  role?: string
}

type AuthContextValue = {
  user: AuthUser | null
  session: Session | null
  isAuthenticated: boolean
  isReady: boolean
  accessError: string | null
  clearAccessError: () => void
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'https://backend-016i.onrender.com'

export const NOT_ALLOWED =
  'You are not allowed to access the GHAFRA dashboard. Only approved admins can sign in. Contact a super admin if you need access.'

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isReady, setIsReady] = useState(false)

  // Why the last sign-in attempt was refused, shown on the login page
  const [accessError, setAccessError] = useState<string | null>(null)

  // Only approved admins get in. /auth/admin/me checks the admin role and the
  // allowlist on the server; anything else signs the session straight out.
  const syncSession = useCallback(async (s: Session | null) => {
    if (!s) {
      setSession(null)
      setUser(null)
      return
    }
    try {
      const res = await fetch(`${API_URL}/auth/admin/me`, {
        headers: { Authorization: `Bearer ${s.access_token}` },
      })
      const body = await res.json().catch(() => null)
      const profile = body?.data ?? body
      if (res.ok && profile?.role === 'admin') {
        setSession(s)
        setUser(profile)
        setAccessError(null)
        return
      }
      setAccessError(
        res.status === 401 || res.status === 403 || res.ok
          ? NOT_ALLOWED
          : 'We could not check your access right now. Please try again.',
      )
    } catch {
      setAccessError('We could not reach the GHAFRA server. Check your connection and try again.')
    }
    setSession(null)
    setUser(null)
    await supabase.auth.signOut()
  }, [])

  useEffect(() => {
    // 1. Restore existing session on mount (handles page refresh)
    // The OAuth callback page registers the admin first, then calls
    // refreshUser itself; checking here would race it and sign them out.
    const onCallback = () => window.location.pathname.startsWith('/auth/callback')

    supabase.auth.getSession().then(({ data }) => {
      const sync = onCallback() ? Promise.resolve() : syncSession(data.session)
      sync.finally(() => setIsReady(true))
    })

    // 2. React to future auth events (sign in, sign out, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!onCallback()) syncSession(s)
    })

    return () => subscription.unsubscribe()
  }, [syncSession])

  const signInWithGoogle = useCallback(async () => {
    setAccessError(null)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }, [])

  const refreshUser = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await syncSession(data.session)
  }, [syncSession])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    // onAuthStateChange fires with null → syncSession clears state
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user, session, isAuthenticated: user?.role === 'admin', isReady,
      accessError, clearAccessError: () => setAccessError(null),
      signInWithGoogle, signOut, refreshUser,
    }),
    [user, session, isReady, accessError, signInWithGoogle, signOut, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside an AuthProvider.')
  return context
}