import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { Logo } from '@/components/Logo'
import { Button, Field, Input, Select } from '@/components/ui'
import { supabase } from '@/integrations/supabase/client'
import { backendConfigured } from '@/lib/env'
import { loginSchema, registerSchema, resetSchema } from '@/schemas'
import { BackendNotice } from '@/components/common/BackendNotice'

function Frame({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas bg-[radial-gradient(90%_45%_at_50%_0%,#D6EEE2_0%,rgba(245,248,246,0)_75%)]">
      <BackendNotice />
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
        <Logo className="mb-7 self-center" imgClass="h-12" />
        <div className="rounded-[28px] border border-line bg-white p-6 shadow-pop sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
export function Login() {
  const nav = useNavigate(); const loc = useLocation()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  const go = async (v: z.infer<typeof loginSchema>) => {
    if (!backendConfigured) return toast.error('Backend not configured')
    const { error } = await supabase.auth.signInWithPassword(v)
    if (error) return toast.error(error.message)
    nav((loc.state as { from?: string } | null)?.from ?? '/discover')
  }
  return (
    <Frame title="Welcome back" sub="Log in to save washrooms, review stops and manage listings.">
      <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
        <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register('password')} /></Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
      </form>
      <div className="mt-4 flex justify-between text-sm"><Link to="/forgot-password" className="text-brand">Forgot password?</Link><Link to="/register" className="text-brand">Create account</Link></div>
    </Frame>
  )
}
export function Register({ defaultType = 'traveller' }: { defaultType?: 'traveller' | 'business' }) {
  const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { account_type: defaultType } })
  const go = async (v: z.infer<typeof registerSchema>) => {
    if (!backendConfigured) return toast.error('Backend not configured')
    const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { data: { full_name: v.full_name, account_type: v.account_type }, emailRedirectTo: window.location.origin } })
    if (error) return toast.error(error.message)
    if (data.session) { toast.success('Welcome to WASHPOINT'); nav(v.account_type === 'business' ? '/business/dashboard' : '/discover') }
    else { toast.success('Check your email to confirm your account.'); nav('/login') }
  }
  return (
    <Frame title="Create your account" sub="Travellers, hotels, dhabas and petrol pumps are all welcome.">
      <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.full_name?.message}><Input autoComplete="name" {...register('full_name')} /></Field>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
        <Field label="Password" error={errors.password?.message} hint="At least 6 characters"><Input type="password" autoComplete="new-password" {...register('password')} /></Field>
        <Field label="I am a"><Select {...register('account_type')}><option value="traveller">Traveller</option><option value="business">Business owner (hotel, dhaba, petrol pump…)</option></Select></Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Create account</Button>
      </form>
      <p className="mt-4 text-sm text-muted">Already registered? <Link to="/login" className="text-brand">Log in</Link></p>
    </Frame>
  )
}
export function Forgot() {
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) })
  const go = async (v: z.infer<typeof resetSchema>) => {
    const { error } = await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: `${window.location.origin}/reset-password` })
    if (error) return toast.error(error.message)
    setSent(true)
  }
  return (
    <Frame title="Reset password" sub="We will email you a reset link.">
      {sent ? <p className="text-sm">If an account exists for that email, a reset link is on its way.</p> : (
        <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
          <Field label="Email" error={errors.email?.message}><Input type="email" {...register('email')} /></Field>
          <Button type="submit" className="w-full" loading={isSubmitting}>Send reset link</Button>
        </form>
      )}
      <p className="mt-4 text-sm"><Link to="/login" className="text-brand">Back to login</Link></p>
    </Frame>
  )
}
export function ResetPassword() {
  const nav = useNavigate()
  const s = z.object({ password: z.string().min(6, 'At least 6 characters') })
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof s>>({ resolver: zodResolver(s) })
  const go = async (v: z.infer<typeof s>) => {
    const { error } = await supabase.auth.updateUser({ password: v.password })
    if (error) return toast.error(error.message)
    toast.success('Password updated'); nav('/discover')
  }
  return (
    <Frame title="Choose a new password" sub="Open this page from the link in your reset email.">
      <form onSubmit={handleSubmit(go)} className="space-y-4" noValidate>
        <Field label="New password" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register('password')} /></Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Update password</Button>
      </form>
    </Frame>
  )
}
