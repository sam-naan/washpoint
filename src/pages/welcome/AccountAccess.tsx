import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { ArrowLeft, MapPin, Store } from 'lucide-react'
import { z } from 'zod'
import { Button, Field, Input } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { BackendNotice } from '@/components/common/BackendNotice'
import { supabase } from '@/integrations/supabase/client'
import { backendConfigured } from '@/lib/env'
import { loginSchema, registerSchema } from '@/schemas'
import type { Role } from '@/types'
import { cn } from '@/lib/utils'

type Kind = 'traveller' | 'provider'
type Mode = 'login' | 'signup'
const signupSchema = registerSchema.omit({ account_type: true })

const COPY = {
  traveller: { icon: MapPin, badge: 'Traveller', login: 'Log in to find washrooms', signup: 'Create a traveller account' },
  provider: { icon: Store, badge: 'Washroom provider', login: 'Provider sign in', signup: 'Register as a provider' },
}

/** Where to go once signed in. The account's role wins over the button that was tapped. */
async function destination(kind: Kind, userId: string) {
  const { data } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
  const role = data?.role as Role | undefined
  if (role === 'ADMIN') return '/admin/dashboard'
  if (kind === 'provider') {
    if (role === 'BUSINESS_OWNER') return '/business/dashboard'
    toast.info('This is a traveller account. Sign up with another email to provide a washroom.')
  }
  return '/home'
}

function LoginForm({ kind }: { kind: Kind }) {
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  const go = async (v: z.infer<typeof loginSchema>) => {
    if (!backendConfigured) return toast.error('Backend not configured')
    const { data, error } = await supabase.auth.signInWithPassword(v)
    if (error) return toast.error(error.message)
    const next = await destination(kind, data.user.id)
    nav(from ?? next, { replace: true })
  }
  return (
    <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
      <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register('password')} /></Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
      <p className="text-center text-sm"><Link to="/forgot-password" className="text-brand">Forgot password?</Link></p>
    </form>
  )
}

function SignupForm({ kind, onDone }: { kind: Kind; onDone: () => void }) {
  const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema) })
  const go = async (v: z.infer<typeof signupSchema>) => {
    if (!backendConfigured) return toast.error('Backend not configured')
    const { data, error } = await supabase.auth.signUp({
      email: v.email, password: v.password,
      options: { data: { full_name: v.full_name, account_type: kind === 'provider' ? 'business' : 'traveller' }, emailRedirectTo: `${window.location.origin}/login/${kind}` },
    })
    if (error) return toast.error(error.message)
    if (!data.session) { toast.success('Check your email to confirm your account, then log in.'); return onDone() }
    toast.success('Welcome to WASHPOINT')
    nav(kind === 'provider' ? '/business/register' : '/home', { replace: true })
  }
  return (
    <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
      <Field label={kind === 'provider' ? 'Owner name' : 'Full name'} error={errors.full_name?.message}><Input autoComplete="name" {...register('full_name')} /></Field>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
      <Field label="Password" error={errors.password?.message} hint="At least 6 characters"><Input type="password" autoComplete="new-password" {...register('password')} /></Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>{kind === 'provider' ? 'Continue to business details' : 'Create account'}</Button>
    </form>
  )
}

export default function AccountAccess() {
  const { kind = 'traveller' } = useParams()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'login')
  if (kind !== 'traveller' && kind !== 'provider') return <Navigate to="/login/traveller" replace />
  const copy = COPY[kind]
  const Icon = copy.icon

  return (
    <main className="min-h-full bg-canvas bg-[radial-gradient(90%_45%_at_50%_0%,#D6EEE2_0%,rgba(245,248,246,0)_75%)] px-5 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackendNotice />
      <div className="flex items-center justify-between">
        <Link to="/" aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white shadow-card"><ArrowLeft className="h-5 w-5" /></Link>
        <Logo height={30} />
        <span className="w-11" />
      </div>

      <div className="mt-8 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700"><Icon className="h-4 w-4" aria-hidden />{copy.badge}</span>
        <h1 className="mt-3 text-2xl font-extrabold">{copy[mode]}</h1>
      </div>

      <div className="mt-6 rounded-[26px] border border-line bg-white p-5 shadow-pop">
        <div role="tablist" aria-label="Log in or sign up" className="mb-5 grid grid-cols-2 rounded-full bg-canvas p-1">
          {(['login', 'signup'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn('relative h-10 rounded-full text-sm font-semibold', mode === m ? 'text-white' : 'text-muted')}>
              {mode === m && <motion.span layoutId="access-tab" className="absolute inset-0 rounded-full bg-brand" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">{m === 'login' ? 'Log in' : 'Sign up'}</span>
            </button>
          ))}
        </div>
        {mode === 'login' ? <LoginForm kind={kind} /> : <SignupForm kind={kind} onDone={() => setMode('login')} />}
      </div>
    </main>
  )
}
