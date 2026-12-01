import { ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useAuth } from '../../../context/auth-context'

export default function LoginPage() {
  const { signInWithGoogle, accessError, isAuthenticated, isReady } = useAuth()
  const location = useLocation()
  const authError = accessError ?? (location.state?.error as string | undefined)

  // Already signed in as an approved admin: go straight to the dashboard
  if (isReady && isAuthenticated) return <Navigate to="/" replace />

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* ... blobs unchanged ... */}

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-10 sm:px-6">
        <div className="grid w-full gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-2xl border border-border/80 bg-card/70 p-7 backdrop-blur-xl sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-xs font-medium tracking-wide text-primary">
              <ShieldCheck className="size-3.5" />
              Secure Admin Access
            </span>
            <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Welcome to GHAFRA Admin Dashboard
            </h1>
            <p className="mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
              Continue with your approved Google account to manage members,
              contributions, housing, and marketplace operations.
            </p>
          </section>

          <section className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card/90 p-7 shadow-[0_20px_70px_-35px_oklch(0.72_0.19_145/0.55)] sm:p-8">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Sign in</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Continue to Dashboard</h2>
            </div>

            {authError && (
              <div role="alert" className="mt-4 flex gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-3 text-sm text-destructive">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">Access denied</p>
                  <p className="mt-0.5">{authError}</p>
                </div>
              </div>
            )}

            <div className="mt-8">
              <Button
                type="button"
                className="h-11 w-full rounded-xl text-sm font-medium"
                onClick={signInWithGoogle}
              >
                Sign in with Google
              </Button>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-border/80 pt-5 text-xs text-muted-foreground">
              <span>Need access? Contact your super admin.</span>
              <ArrowRight className="size-3.5" />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}