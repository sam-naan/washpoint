import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Button, Card, EmptyState, Field, Input, Select, Skeleton, Badge, Stars, Switch } from '@/components/ui'
import { WashroomCard } from '@/components/washrooms/WashroomCard'
import { ImageDropzone } from '@/components/common/ImageDropzone'
import { useAuth } from '@/hooks/useAuth'
import { profileSchema } from '@/schemas'
import { listActivity, listMyReports, listMyReviews, updateProfile, uploadAvatar } from '@/services/community'
import { listMyWashrooms, listSaved } from '@/services/washrooms'
import { REPORT_LABEL } from '@/types'
import { initials, timeAgo } from '@/lib/utils'

const ACT: Record<string, string> = { REVIEW_SUBMITTED: 'Submitted a review', REPORT_SUBMITTED: 'Submitted a report', WASHROOM_SAVED: 'Saved a washroom' }
const shell = (children: React.ReactNode) => <div className="min-h-screen bg-canvas"><SiteHeader /><main className="container-page py-8">{children}</main></div>

export function SavedPage() {
  const { session } = useAuth()
  const q = useQuery({ queryKey: ['saved', session?.user.id], queryFn: () => listSaved(session!.user.id), enabled: !!session })
  return shell(<>
    <h1 className="text-2xl font-bold">Saved washrooms</h1>
    <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {q.isLoading ? <Skeleton className="h-36" /> : q.data?.length ? q.data.map((w) => <Link key={w.id} to={`/washroom/${w.id}`}><WashroomCard w={w} /></Link>) : <div className="md:col-span-3"><EmptyState title="Nothing saved yet" body="Save a washroom from its detail page to find it quickly later." action={<Button asChild><Link to="/discover">Discover washrooms</Link></Button>} /></div>}
    </div>
  </>)
}
export function MyReviews() {
  const { session } = useAuth()
  const q = useQuery({ queryKey: ['myReviews', session?.user.id], queryFn: () => listMyReviews(session!.user.id), enabled: !!session })
  return shell(<>
    <h1 className="text-2xl font-bold">My reviews</h1>
    <div className="mt-6 space-y-3">
      {q.isLoading ? <Skeleton className="h-24" /> : q.data?.length ? q.data.map((r) => (
        <Card key={r.id} className="p-4"><div className="flex items-center justify-between"><Link className="font-display font-semibold text-brand" to={`/washroom/${r.washroom_id}`}>{r.washrooms?.name}</Link><Badge tone={r.moderation_status === 'APPROVED' ? 'green' : 'amber'}>{r.moderation_status}</Badge></div>
          <div className="mt-1 flex items-center gap-2 text-sm"><Stars value={r.cleanliness_rating} /><span className="text-muted">{new Date(r.created_at).toLocaleDateString()}</span></div>{r.comment && <p className="mt-2 text-sm">{r.comment}</p>}</Card>
      )) : <EmptyState title="No reviews yet" body="After you visit a washroom, share your experience to help other travellers." />}
    </div>
  </>)
}
export default function Profile() {
  const { session, profile, refreshProfile } = useAuth(); const qc = useQueryClient()
  const uid = session!.user.id
  const [avatar, setAvatar] = useState<File[]>([])
  const reviews = useQuery({ queryKey: ['myReviews', uid], queryFn: () => listMyReviews(uid) })
  const reports = useQuery({ queryKey: ['myReports', uid], queryFn: () => listMyReports(uid) })
  const activity = useQuery({ queryKey: ['activity', uid], queryFn: () => listActivity(uid) })
  const saved = useQuery({ queryKey: ['saved', uid], queryFn: () => listSaved(uid) })
  const mine = useQuery({ queryKey: ['mine', uid], queryFn: () => listMyWashrooms(uid) })
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { full_name: profile?.full_name ?? '', phone: profile?.phone ?? '', preferred_language: profile?.preferred_language ?? 'en' } })
  const prefs = profile?.accessibility_preferences ?? {}
  const savePrefs = async (k: string, v: boolean) => { try { await updateProfile(uid, { accessibility_preferences: { ...prefs, [k]: v } }); await refreshProfile() } catch (e) { toast.error((e as Error).message) } }
  const save = async (v: z.infer<typeof profileSchema>) => {
    try {
      await updateProfile(uid, { full_name: v.full_name, phone: v.phone || null, preferred_language: v.preferred_language })
      if (avatar[0]) await uploadAvatar(avatar[0], uid)
      await refreshProfile(); qc.invalidateQueries(); toast.success('Profile updated'); setAvatar([])
    } catch (e) { toast.error((e as Error).message) }
  }
  return shell(<>
    <div className="flex items-center gap-4">
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 font-display text-lg font-bold text-brand-700">{initials(profile?.full_name)}</span>}
      <div><h1 className="text-2xl font-bold">{profile?.full_name}</h1><p className="text-sm text-muted">{profile?.email} · {profile?.role.replace('_', ' ').toLowerCase()}</p></div>
    </div>
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Card className="p-5"><h2 className="font-semibold">Account settings</h2>
          <form onSubmit={handleSubmit(save)} className="mt-4 space-y-3" noValidate>
            <Field label="Full name" error={errors.full_name?.message}><Input {...register('full_name')} /></Field>
            <Field label="Phone (optional)" error={errors.phone?.message}><Input type="tel" {...register('phone')} /></Field>
            <Field label="Preferred language"><Select {...register('preferred_language')}><option value="en">English</option><option value="kn">ಕನ್ನಡ (Kannada)</option><option value="hi">हिन्दी (Hindi)</option><option value="mr">मराठी (Marathi)</option></Select></Field>
            <Field label="Profile image"><ImageDropzone files={avatar} onChange={setAvatar} max={1} label="Choose image" /></Field>
            <Button type="submit" className="w-full" loading={isSubmitting}>Save changes</Button>
          </form></Card>
        <Card className="p-5"><h2 className="font-semibold">Accessibility preferences</h2>
          <div className="mt-3 space-y-3 text-sm">{[['wheelchair', 'Wheelchair accessible'], ['women_friendly', 'Women-friendly facilities'], ['baby_changing', 'Baby changing'], ['elderly', 'Easy access for elderly']].map(([k, l]) => <label key={k} className="flex items-center justify-between gap-3">{l}<Switch label={l} checked={!!prefs[k]} onCheckedChange={(v) => savePrefs(k, v)} /></label>)}</div></Card>
      </div>
      <div className="space-y-6">
        <Card className="p-5"><h2 className="font-semibold">Saved washrooms ({saved.data?.length ?? 0})</h2>
          <div className="mt-3 space-y-2">{saved.data?.slice(0, 3).map((w) => <Link key={w.id} to={`/washroom/${w.id}`} className="block text-sm text-brand">{w.name}</Link>)}{saved.data?.length === 0 && <p className="text-sm text-muted">None yet.</p>}<Link to="/saved" className="text-xs text-muted underline">View all</Link></div></Card>
        <Card className="p-5"><h2 className="font-semibold">Submitted reviews ({reviews.data?.length ?? 0})</h2>
          <ul className="mt-3 space-y-2 text-sm">{reviews.data?.slice(0, 5).map((r) => <li key={r.id} className="flex justify-between"><span>{r.washrooms?.name}</span><Stars value={r.cleanliness_rating} /></li>)}{reviews.data?.length === 0 && <li className="text-muted">None yet.</li>}</ul></Card>
        <Card className="p-5"><h2 className="font-semibold">Submitted reports</h2>
          <ul className="mt-3 space-y-2 text-sm">{reports.data?.map((r) => <li key={r.id} className="flex justify-between gap-2"><span>{REPORT_LABEL[r.report_type]} · {r.washrooms?.name}</span><Badge tone={r.status === 'RESOLVED' ? 'green' : 'amber'}>{r.status}</Badge></li>)}{reports.data?.length === 0 && <li className="text-muted">None yet.</li>}</ul></Card>
        <Card className="p-5"><h2 className="font-semibold">My suggested washrooms</h2>
          <ul className="mt-3 space-y-2 text-sm">{mine.data?.map((w) => <li key={w.id} className="flex justify-between"><span>{w.name}</span><Badge tone={w.verification_status === 'VERIFIED' ? 'green' : 'amber'}>{w.verification_status}</Badge></li>)}{mine.data?.length === 0 && <li className="text-muted">You have not suggested any. <Link to="/suggest" className="text-brand">Suggest one</Link></li>}</ul></Card>
        <Card className="p-5"><h2 className="font-semibold">Recent activity</h2>
          <ul className="mt-3 space-y-2 text-sm">{activity.data?.map((a) => <li key={a.id} className="flex justify-between"><span>{ACT[a.activity_type] ?? a.activity_type}</span><span className="text-muted">{timeAgo(a.created_at)}</span></li>)}{activity.data?.length === 0 && <li className="text-muted">No activity yet.</li>}</ul></Card>
      </div>
    </div>
  </>)
}
