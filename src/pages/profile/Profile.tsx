import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { BookmarkCheck, ChevronRight, Flag, LogOut, MapPin, MessageSquare, PlusCircle } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Badge, Button, Card, EmptyState, Field, Input, Select, Skeleton, Stars, Switch } from '@/components/ui'
import { PlaceCard } from '@/components/washrooms/PlaceCard'
import { ImageDropzone } from '@/components/common/ImageDropzone'
import { useAuth } from '@/hooks/useAuth'
import { useSaved } from '@/hooks/useSaved'
import { profileSchema } from '@/schemas'
import { listActivity, listMyReports, listMyReviews, updateProfile, uploadAvatar } from '@/services/community'
import { listMyWashrooms, listSaved } from '@/services/washrooms'
import { REPORT_LABEL } from '@/types'
import { initials, timeAgo } from '@/lib/utils'

const ACT: Record<string, string> = { REVIEW_SUBMITTED: 'Submitted a review', REPORT_SUBMITTED: 'Submitted a report', WASHROOM_SAVED: 'Saved a washroom' }
const shell = (children: React.ReactNode) => <div className="min-h-full bg-canvas"><SiteHeader /><main className="px-5 pb-8 pt-5">{children}</main></div>

export function SavedPage() {
  const { session } = useAuth()
  const saved = useSaved()
  const q = useQuery({ queryKey: ['saved', session?.user.id], queryFn: () => listSaved(session!.user.id), enabled: !!session })
  return shell(<>
    <h1 className="font-display text-2xl font-extrabold">Saved washrooms</h1>
    <p className="mt-1 text-sm text-muted">{q.data ? `${q.data.length} ${q.data.length === 1 ? 'place' : 'places'} you saved` : 'Places you saved for later'}</p>
    <div className="mt-5 space-y-4">
      {q.isLoading && Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-[270px] w-full rounded-[24px]" />)}
      {q.isError && <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">Could not load your saved places. Check your connection and try again.</p>}
      {q.data?.map((w) => (
        <PlaceCard key={w.id} w={w} action={
          <button type="button" aria-label={`Remove ${w.name} from saved`} onClick={() => saved.toggle(w.id)} className="grid h-11 w-11 place-items-center rounded-full bg-white/95 text-brand-700 shadow-card transition-transform active:scale-90">
            <BookmarkCheck className="h-5 w-5" aria-hidden />
          </button>} />
      ))}
      {q.data?.length === 0 && <EmptyState icon={<BookmarkCheck className="h-7 w-7" />} title="Nothing saved yet" body="Tap Save on a washroom to keep it here for your next trip." action={<Button asChild><Link to="/discover"><MapPin className="h-4 w-4" />Find washrooms</Link></Button>} />}
    </div>
  </>)
}

export function MyReviews() {
  const { session } = useAuth()
  const q = useQuery({ queryKey: ['myReviews', session?.user.id], queryFn: () => listMyReviews(session!.user.id), enabled: !!session })
  return shell(<>
    <h1 className="font-display text-2xl font-extrabold">My reviews</h1>
    <div className="mt-5 space-y-3">
      {q.isLoading && <Skeleton className="h-24 w-full" />}
      {q.data?.map((r) => (
        <Card key={r.id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <Link className="py-1 font-display font-semibold text-brand" to={`/washroom/${r.washroom_id}`}>{r.washrooms?.name}</Link>
            <Badge tone={r.moderation_status === 'APPROVED' ? 'green' : r.moderation_status === 'PENDING' ? 'amber' : 'red'}>{r.moderation_status === 'REJECTED' ? 'HIDDEN' : r.moderation_status}</Badge>
          </div>
          <div className="mt-1 flex items-center gap-2 text-sm"><Stars value={r.cleanliness_rating} /><span className="text-muted">{new Date(r.created_at).toLocaleDateString()}</span></div>
          {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
        </Card>
      ))}
      {q.data?.length === 0 && <EmptyState icon={<MessageSquare className="h-7 w-7" />} title="No reviews yet" body="After you visit a washroom, share your experience to help other travellers." action={<Button asChild><Link to="/discover">Find a washroom</Link></Button>} />}
    </div>
  </>)
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <Card className="p-4"><div className="flex items-center justify-between gap-3"><h2 className="font-display font-bold">{title}</h2>{action}</div><div className="mt-3">{children}</div></Card>
}

export default function Profile() {
  const { session, profile, refreshProfile, signOut } = useAuth(); const qc = useQueryClient(); const nav = useNavigate()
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
  const role = profile?.role === 'BUSINESS_OWNER' ? 'Provider' : profile?.role === 'ADMIN' ? 'Admin' : 'Traveller'
  const tiles = [
    { to: '/saved', icon: BookmarkCheck, n: saved.data?.length, label: 'Saved' },
    { to: '/reviews', icon: MessageSquare, n: reviews.data?.length, label: 'Reviews' },
    { to: '#reports', icon: Flag, n: reports.data?.length, label: 'Reports' },
  ]
  return shell(<div className="space-y-4">
    <section className="flex items-center gap-4 rounded-[26px] bg-[linear-gradient(135deg,#0C3B2D,#087F5B)] p-5 text-white">
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-16 w-16 rounded-full border-2 border-white/60 object-cover" /> : <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white/20 font-display text-xl font-extrabold">{initials(profile?.full_name)}</span>}
      <div className="min-w-0">
        <h1 className="truncate font-display text-xl font-extrabold text-white">{profile?.full_name}</h1>
        <p className="truncate text-sm text-white/85">{profile?.email}</p>
        <span className="mt-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{role}</span>
      </div>
    </section>

    <div className="grid grid-cols-3 gap-3">
      {tiles.map(({ to, icon: I, n, label }) => (
        <Link key={label} to={to} className="rounded-2xl border border-line bg-white py-3 text-center shadow-card active:scale-[0.98]">
          <I className="mx-auto h-5 w-5 text-brand" aria-hidden /><p className="mt-1 font-display text-xl font-extrabold">{n ?? 0}</p><p className="text-xs font-medium text-muted">{label}</p>
        </Link>))}
    </div>

    <Section title="Account settings">
      <form onSubmit={handleSubmit(save)} className="space-y-3" noValidate>
        <Field label="Full name" error={errors.full_name?.message}><Input {...register('full_name')} /></Field>
        <Field label="Phone (optional)" error={errors.phone?.message}><Input type="tel" {...register('phone')} /></Field>
        <Field label="Preferred language"><Select {...register('preferred_language')}><option value="en">English</option><option value="kn">ಕನ್ನಡ (Kannada)</option><option value="hi">हिन्दी (Hindi)</option><option value="mr">मराठी (Marathi)</option></Select></Field>
        <p className="-mt-1 text-xs text-muted">Language is saved to your profile. The app is shown in English for now.</p>
        <Field label="Profile image"><ImageDropzone files={avatar} onChange={setAvatar} max={1} label="Choose image" /></Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Save changes</Button>
      </form>
    </Section>

    <Section title="Accessibility preferences">
      <p className="mb-1 text-xs text-muted">Saved to your profile for the washrooms you look for.</p>
      <div className="divide-y divide-line">
        {[['wheelchair', 'Wheelchair accessible'], ['women_friendly', 'Women-friendly facilities'], ['baby_changing', 'Baby changing'], ['elderly', 'Easy access for elderly']].map(([k, l]) => (
          <label key={k} className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium">{l}<Switch label={l} checked={!!prefs[k]} onCheckedChange={(v) => savePrefs(k, v)} /></label>))}
      </div>
    </Section>

    <Section title="My suggested washrooms" action={<Link to="/suggest" className="inline-flex items-center gap-1 py-2 text-sm font-semibold text-brand"><PlusCircle className="h-4 w-4" aria-hidden />Suggest one</Link>}>
      <ul className="space-y-2 text-sm">
        {mine.data?.map((w) => <li key={w.id} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{w.name}</span><Badge tone={w.verification_status === 'VERIFIED' ? 'green' : 'amber'}>{w.verification_status}</Badge></li>)}
        {mine.data?.length === 0 && <li className="text-muted">You have not suggested any yet.</li>}
      </ul>
    </Section>

    <div id="reports"><Section title="My reports">
      <ul className="space-y-2 text-sm">
        {reports.data?.map((r) => <li key={r.id} className="flex items-center justify-between gap-3"><span className="min-w-0">{REPORT_LABEL[r.report_type]}<span className="block truncate text-xs text-muted">{r.washrooms?.name}</span></span><Badge tone={r.status === 'RESOLVED' ? 'green' : 'amber'}>{r.status}</Badge></li>)}
        {reports.data?.length === 0 && <li className="text-muted">No reports yet.</li>}
      </ul>
    </Section></div>

    <Section title="Recent activity">
      <ul className="space-y-2 text-sm">
        {activity.data?.map((a) => <li key={a.id} className="flex justify-between gap-3"><span>{ACT[a.activity_type] ?? a.activity_type}</span><span className="shrink-0 text-muted">{timeAgo(a.created_at)}</span></li>)}
        {activity.data?.length === 0 && <li className="text-muted">No activity yet.</li>}
      </ul>
    </Section>

    <Link to="/about" className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3.5 text-sm font-semibold shadow-card">About, privacy and terms<ChevronRight className="h-4 w-4 text-muted" aria-hidden /></Link>
    <Button variant="outline" className="w-full text-danger" onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-4 w-4" />Log out</Button>
  </div>)
}
