import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { adminGoogleSignIn } from '../api/auth'
import { NOT_ALLOWED, useAuth } from '../../context/auth-context'

export default function AuthCallback() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const handleCallback = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (error || !data.session) {
        console.error('No session after OAuth redirect:', error)
        navigate('/auth/login', { replace: true })
        return
      }

      try {
        await adminGoogleSignIn(data.session.access_token)
      } catch (err) {
        const status = (err as { status?: number })?.status
        await supabase.auth.signOut()
        navigate('/auth/login', {
          replace: true,
          state: {
            error: status === 403 || status === 401
              ? NOT_ALLOWED
              : 'Sign-in failed. Please try again in a moment.',
          },
        })
        return
      }

      // refreshUser re-checks admin access and signs out if it is refused;
      // the login page then shows the reason.
      await refreshUser()
      navigate('/', { replace: true })
    }

    handleCallback()
  }, [navigate, refreshUser])

  return (
    <div className="grid min-h-screen place-items-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
      <p className="text-sm text-muted-foreground">Signing in…</p>
    </div>
  )
}