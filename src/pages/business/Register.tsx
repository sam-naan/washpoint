import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { z } from 'zod'
import { ArrowLeft, Bath, Building2, Camera, Check, Fuel, Hotel, LocateFixed, MapPin, Soup, Store, Utensils } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { ImageDropzone } from '@/components/common/ImageDropzone'
import MapView from '@/components/maps/MapView'
import { PlaceInput } from '@/components/maps/PlaceInput'
import { Button, ErrorState, Field, Input, Skeleton, Switch, Textarea } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { reverseGeocode } from '@/integrations/maps/geoapify'
import { myBusinesses, registerBusiness } from '@/services/business'
import { addWashroomImage, createWashroom } from '@/services/washrooms'
import { CATEGORY_LABEL, ENTRY_LABEL, FACILITY_LABEL, FACILITY_TYPES, type Category, type Facility, type FacilityType } from '@/types'
import { cn } from '@/lib/utils'

const phone = z.string().regex(/^[0-9+() -]{7,20}$/, 'Enter a valid phone number')
const schema = z.object({
  business_name: z.string().min(2, 'Enter the business name').max(120),
  owner_name: z.string().min(2, 'Enter the owner name').max(80),
  category: z.string(),
  phone,
  email: z.string().email('Enter a valid email'),
  description: z.string().max(600).optional(),
  address: z.string().min(5, 'Enter the full address'),
  latitude: z.number({ error: 'Pick a place or use your location' }).min(-90).max(90),
  longitude: z.number({ error: 'Pick a place or use your location' }).min(-180).max(180),
  washroom_name: z.string().min(2, 'Give the washroom a name').max(140),
  entry_type: z.enum(['FREE', 'PAID', 'CUSTOMER_ONLY', 'PUBLIC']),
  entry_fee: z.number().min(0).max(1000),
  access_notes: z.string().max(400).optional(),
  always_open: z.boolean(),
  open: z.string(),
  close: z.string(),
}).refine((v) => v.entry_type !== 'PAID' || v.entry_fee > 0, { path: ['entry_fee'], message: 'Enter the fee for paid entry' })
type Values = z.infer<typeof schema>

const STEPS = ['Business', 'Location', 'Washroom', 'Photos']
const STEP_FIELDS: FieldPath<Values>[][] = [
  ['business_name', 'owner_name', 'category', 'phone', 'email'],
  ['address', 'latitude', 'longitude'],
  ['washroom_name', 'entry_type', 'entry_fee'],
  [],
]
const CATEGORY_ICON: Record<Category, typeof Hotel> = { PUBLIC_TOILET: Bath, HOTEL: Hotel, RESTAURANT: Utensils, DHABA: Soup, PETROL_PUMP: Fuel, HIGHWAY_RESTAURANT: Store, OTHER: Building2 }

const chip = (on: boolean) => cn('rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors', on ? 'border-brand bg-brand-50 text-brand-700' : 'border-line bg-white text-ink/80')

export default function BusinessRegister() {
  const { session, role, loading, profile, refreshProfile } = useAuth()
  const nav = useNavigate()
  const qc = useQueryClient()
  const [step, setStep] = useState(0)
  const [facilities, setFacilities] = useState<Set<string>>(new Set(['RUNNING_WATER']))
  const [photos, setPhotos] = useState<File[]>([])
  const [placeText, setPlaceText] = useState('')
  const [locating, setLocating] = useState(false)
  const { register, handleSubmit, watch, setValue, trigger, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'DHABA', entry_type: 'CUSTOMER_ONLY', entry_fee: 0, always_open: false, open: '06:00', close: '22:00', owner_name: profile?.full_name ?? '', email: session?.user.email ?? '' },
  })
  const v = watch()
  const hasPin = Number.isFinite(v.latitude) && Number.isFinite(v.longitude)

  if (loading || (session && !profile)) return <div className="p-6"><Skeleton className="h-8 w-48" /><Skeleton className="mt-4 h-72 w-full" /></div>
  if (!session) return <Navigate to="/login/provider?mode=signup" replace />
  if (role === 'USER') return (
    <div className="min-h-full bg-canvas"><SiteHeader /><main className="p-4"><ErrorState message="This account was created as a traveller. Sign up with another email as a provider to list a washroom." /></main></div>
  )

  const setPoint = (lat: number, lng: number) => {
    setValue('latitude', Number(lat.toFixed(6)), { shouldValidate: true })
    setValue('longitude', Number(lng.toFixed(6)), { shouldValidate: true })
  }
  const locate = () => {
    if (!navigator.geolocation) return toast.error('Location is not available on this device')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        setPoint(p.coords.latitude, p.coords.longitude)
        const address = await reverseGeocode({ lat: p.coords.latitude, lng: p.coords.longitude }).catch(() => null)
        if (address) { setValue('address', address, { shouldValidate: true }); setPlaceText(address) }
        setLocating(false)
      },
      () => { setLocating(false); toast.error('Could not read your location. Search the address instead.') },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }
  const next = async () => {
    if (!(await trigger(STEP_FIELDS[step]))) return
    if (step === 1 && !v.washroom_name) setValue('washroom_name', `${v.business_name} washroom`)
    setStep((s) => s + 1)
  }
  const toggle = (t: string) => setFacilities((prev) => { const n = new Set(prev); if (n.has(t)) n.delete(t); else n.add(t); return n })

  const submit = async (d: Values) => {
    try {
      // reuse the business if an earlier attempt got that far
      const existing = (await myBusinesses(session.user.id))[0]
      const business = existing ?? await registerBusiness(session.user.id, {
        business_name: d.business_name, owner_name: d.owner_name, category: d.category, phone: d.phone, email: d.email,
        description: d.description || null, address: d.address, latitude: d.latitude, longitude: d.longitude,
      })
      const list: Facility[] = FACILITY_TYPES.map((t) => ({ facility_type: t as FacilityType, availability_status: facilities.has(t) ? 'AVAILABLE' : 'NOT_VERIFIED' }))
      const washroom = await createWashroom({
        business_id: business.id, name: d.washroom_name, category: d.category, description: d.description || undefined,
        address: d.address, latitude: d.latitude, longitude: d.longitude, phone: d.phone,
        entry_type: d.entry_type, entry_fee: d.entry_type === 'PAID' ? d.entry_fee : 0, access_notes: d.access_notes || undefined,
        opening_hours: { always_open: d.always_open, days: d.always_open ? {} : { all: { open: d.open, close: d.close } } },
      }, list)
      for (const f of photos) await addWashroomImage(washroom.id, session.user.id, f)
      await refreshProfile()
      qc.invalidateQueries()
      toast.success('Submitted. An administrator will verify your listing.')
      nav('/business/dashboard', { replace: true })
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="min-h-full bg-canvas">
      <SiteHeader />
      <main className="px-4 pb-8 pt-4">
        <h1 className="text-2xl font-extrabold">Set up your washroom</h1>
        <p className="mt-1 text-sm text-muted">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        <ol className="mt-3 flex gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-brand' : 'bg-line')}><span className="sr-only">{s}</span></li>)}
        </ol>

        <form onSubmit={handleSubmit(submit)} noValidate onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault() }}>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="mt-5 space-y-4">
              {step === 0 && <>
                <fieldset>
                  <legend className="field-label">What kind of place is it?</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => { const I = CATEGORY_ICON[c]; return (
                      <button key={c} type="button" aria-pressed={v.category === c} onClick={() => setValue('category', c)} className={cn(chip(v.category === c), 'flex items-center gap-2 text-left')}>
                        <I className="h-5 w-5 shrink-0" aria-hidden /><span className="leading-tight">{CATEGORY_LABEL[c]}</span>
                      </button>) })}
                  </div>
                </fieldset>
                <Field label="Business name" error={errors.business_name?.message}><Input placeholder="e.g. Shree Highway Dhaba" {...register('business_name')} /></Field>
                <Field label="Owner name" error={errors.owner_name?.message}><Input autoComplete="name" {...register('owner_name')} /></Field>
                <Field label="Contact phone" error={errors.phone?.message}><Input type="tel" placeholder="+91 98765 43210" {...register('phone')} /></Field>
                <Field label="Contact email" error={errors.email?.message}><Input type="email" {...register('email')} /></Field>
                <Field label="About your place (optional)"><Textarea placeholder="Parking, food, how often the washroom is cleaned" {...register('description')} /></Field>
              </>}

              {step === 1 && <>
                <Button type="button" variant="soft" className="w-full" onClick={locate} loading={locating}><LocateFixed className="h-4 w-4" />I am at the washroom: use my location</Button>
                <div>
                  <label className="field-label" htmlFor="reg-place">Or search the address</label>
                  <PlaceInput id="reg-place" label="Search the address" placeholder="Landmark, road or town" value={placeText} onChange={setPlaceText}
                    onPlace={(p) => { setValue('address', p.label, { shouldValidate: true }); setPoint(p.location.lat, p.location.lng) }} />
                </div>
                <div className="overflow-hidden rounded-2xl border border-line bg-white">
                  {hasPin
                    ? <MapView key={`${v.latitude},${v.longitude}`} className="h-[190px] w-full" washrooms={[]} center={{ lat: v.latitude, lng: v.longitude }} userPosition={{ lat: v.latitude, lng: v.longitude }} />
                    : <div className="grid h-[120px] place-items-center text-center text-sm text-muted"><span><MapPin className="mx-auto mb-1 h-6 w-6 text-brand" aria-hidden />Your pin appears here</span></div>}
                </div>
                <Field label="Full address" error={errors.address?.message}><Textarea {...register('address')} /></Field>
                {(errors.latitude || errors.longitude) && <p role="alert" className="field-error">Pick a place or use your location so travellers can reach you.</p>}
              </>}

              {step === 2 && <>
                <Field label="Washroom name" error={errors.washroom_name?.message}><Input {...register('washroom_name')} /></Field>
                <fieldset>
                  <legend className="field-label">Who can use it?</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(['FREE', 'PAID', 'CUSTOMER_ONLY', 'PUBLIC'] as const).map((t) => <button key={t} type="button" aria-pressed={v.entry_type === t} onClick={() => setValue('entry_type', t)} className={chip(v.entry_type === t)}>{ENTRY_LABEL[t]}</button>)}
                  </div>
                </fieldset>
                {v.entry_type === 'PAID' && <Field label="Entry fee (₹)" error={errors.entry_fee?.message}><Input inputMode="decimal" {...register('entry_fee', { setValueAs: (x) => Number(x) || 0 })} /></Field>}
                <div className="rounded-2xl border border-line bg-white p-4">
                  <label className="flex items-center justify-between gap-3 text-sm font-semibold">Open 24 hours<Switch label="Open 24 hours" checked={v.always_open} onCheckedChange={(on) => setValue('always_open', on)} /></label>
                  {!v.always_open && <div className="mt-3 grid grid-cols-2 gap-3"><Field label="Opens"><Input type="time" {...register('open')} /></Field><Field label="Closes"><Input type="time" {...register('close')} /></Field></div>}
                </div>
                <fieldset>
                  <legend className="field-label">Facilities you have</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {FACILITY_TYPES.map((t) => { const on = facilities.has(t); return (
                      <button key={t} type="button" aria-pressed={on} onClick={() => toggle(t)} className={cn(chip(on), 'flex items-center gap-2 text-left text-[13px] leading-tight')}>
                        <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', on ? 'border-brand bg-brand text-white' : 'border-line')}>{on && <Check className="h-3 w-3" aria-hidden />}</span>
                        {FACILITY_LABEL[t as FacilityType]}
                      </button>) })}
                  </div>
                </fieldset>
                <Field label="Rules for visitors (optional)"><Input placeholder="e.g. Ask at the counter for the key" {...register('access_notes')} /></Field>
              </>}

              {step === 3 && <>
                <div className="rounded-2xl border border-line bg-white p-4">
                  <p className="flex items-center gap-2 font-display font-bold"><Camera className="h-5 w-5 text-brand" aria-hidden />Add photos</p>
                  <p className="mb-3 mt-1 text-xs text-muted">Entrance, inside and wash basin. Listings with photos are chosen more often. No people in the pictures.</p>
                  <ImageDropzone files={photos} onChange={setPhotos} max={6} label="Upload washroom photos" />
                </div>
                <dl className="space-y-2 rounded-2xl border border-line bg-white p-4 text-sm">
                  <p className="font-display font-bold">Check before sending</p>
                  {([['Business', v.business_name], ['Type', CATEGORY_LABEL[v.category as Category]], ['Phone', v.phone], ['Address', v.address], ['Washroom', v.washroom_name],
                    ['Entry', v.entry_type === 'PAID' ? `Paid, ₹${v.entry_fee}` : ENTRY_LABEL[v.entry_type]], ['Hours', v.always_open ? 'Open 24 hours' : `${v.open} to ${v.close}`],
                    ['Facilities', `${facilities.size} selected`], ['Photos', `${photos.length} added`]] as const).map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words text-right font-medium">{val}</dd></div>
                  ))}
                </dl>
              </>}
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex gap-3">
            {step > 0 && <Button type="button" variant="outline" size="lg" aria-label="Previous step" onClick={() => setStep((s) => s - 1)}><ArrowLeft className="h-5 w-5" /></Button>}
            {step < STEPS.length - 1
              ? <Button key="next" type="button" size="lg" className="flex-1" onClick={next}>Continue</Button>
              : <Button key="submit" type="submit" size="lg" className="flex-1" loading={isSubmitting}>Submit for verification</Button>}
          </div>
        </form>
      </main>
    </div>
  )
}
