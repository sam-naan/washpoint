import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { Logo } from '@/components/Logo'
import { Button, Field, Input } from '@/components/ui'
import { supabase } from '@/integrations/supabase/client'
import { backendConfigured } from '@/lib/env'
import { resetSchema } from '@/schemas'
import { BackendNotice } from '@/components/common/BackendNotice'

function Frame({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-canvas bg-[radial-gradient(90%_45%_at_50%_0%,#D6EEE2_0%,rgba(245,248,246,0)_75%)]">
      <BackendNotice />
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-10">
        <Logo className="mb-7 self-center" height={48} />
        <div className="rounded-[28px] border border-line bg-white p-6 shadow-pop sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted">{sub}</p>
          {children}
        </div>
      </div>
    </div>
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
      <p className="mt-2 text-sm"><Link to="/login" className="inline-block py-2 text-brand">Back to login</Link></p>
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
