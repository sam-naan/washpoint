import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button, Field, Input, Select, Switch, Textarea } from '@/components/ui'
import { ImageDropzone } from '@/components/common/ImageDropzone'
import PlaceHint from './PlaceHint'
import { washroomSchema, type WashroomForm as FormValues } from '@/schemas'
import { CATEGORY_LABEL, ENTRY_LABEL, FACILITY_LABEL, FACILITY_TYPES, type Facility, type FacilityAvailability, type FacilityType, type Washroom } from '@/types'
import { addWashroomImage, createWashroom, updateWashroom } from '@/services/washrooms'
import { useAuth } from '@/hooks/useAuth'

const FAC_STATES: FacilityAvailability[] = ['NOT_VERIFIED', 'AVAILABLE', 'UNAVAILABLE']
const FAC_TEXT: Record<FacilityAvailability, string> = { NOT_VERIFIED: 'Not sure', AVAILABLE: 'Available', UNAVAILABLE: 'Unavailable' }

export function WashroomForm({ businessId, existing, defaults, onSaved, submitLabel = 'Submit for review' }: {
  businessId?: string | null; existing?: Washroom; defaults?: Partial<FormValues>; onSaved?: (w: Washroom) => void; submitLabel?: string
}) {
  const { session } = useAuth()
  const oh = existing?.opening_hours; const d0 = oh?.days?.all
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(washroomSchema),
    defaultValues: existing ? {
      name: existing.name, category: existing.category, description: existing.description ?? '', address: existing.address, latitude: existing.latitude, longitude: existing.longitude,
      phone: existing.phone ?? '', entry_type: existing.entry_type, entry_fee: Number(existing.entry_fee), access_notes: existing.access_notes ?? '',
      always_open: oh?.always_open ?? false, open: d0?.open ?? '08:00', close: d0?.close ?? '21:00',
    } : { category: 'DHABA', entry_type: 'CUSTOMER_ONLY', entry_fee: 0, always_open: false, open: '08:00', close: '21:00', ...defaults },
  })
  const [fac, setFac] = useState<Record<string, FacilityAvailability>>(() => Object.fromEntries((existing?.washroom_facilities ?? []).map((f) => [f.facility_type, f.availability_status])))
  const [photos, setPhotos] = useState<File[]>([])
  const entry = watch('entry_type'); const always = watch('always_open')

  const submit = async (v: FormValues) => {
    try {
      const facilities: Facility[] = FACILITY_TYPES.map((t) => ({ facility_type: t as FacilityType, availability_status: fac[t] ?? 'NOT_VERIFIED' }))
      const payload = {
        name: v.name, category: v.category, description: v.description || undefined, address: v.address, latitude: v.latitude, longitude: v.longitude, phone: v.phone || undefined,
        entry_type: v.entry_type, entry_fee: v.entry_type === 'PAID' ? v.entry_fee : 0, access_notes: v.access_notes || undefined,
        opening_hours: { always_open: v.always_open, days: v.always_open ? {} : { all: { open: v.open, close: v.close } } },
      }
      let w: Washroom
      if (existing) { await updateWashroom(existing.id, payload, facilities); w = existing }
      else w = await createWashroom({ ...payload, business_id: businessId ?? null }, facilities)
      for (const f of photos) await addWashroomImage(w.id, session!.user.id, f)
      toast.success(existing ? 'Changes saved' : 'Submitted — an administrator will review your listing.')
      onSaved?.(w)
    } catch (e) { toast.error((e as Error).message) }
  }
  const useHere = () => navigator.geolocation?.getCurrentPosition((p) => { setValue('latitude', Number(p.coords.latitude.toFixed(6))); setValue('longitude', Number(p.coords.longitude.toFixed(6))) }, () => toast.error('Location unavailable'))

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Washroom name" error={errors.name?.message}><Input {...register('name')} /></Field>
        <Field label="Category" error={errors.category?.message}><Select {...register('category')}>{Object.entries(CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <div className="sm:col-span-2"><Field label="Address" error={errors.address?.message}><Input {...register('address')} /></Field></div>
        <Field label="Latitude" error={errors.latitude?.message}><Input inputMode="decimal" {...register('latitude', { valueAsNumber: true })} /></Field>
        <Field label="Longitude" error={errors.longitude?.message}><Input inputMode="decimal" {...register('longitude', { valueAsNumber: true })} /></Field>
        <div className="sm:col-span-2"><Button type="button" variant="outline" size="sm" onClick={useHere}>Use my current location</Button><PlaceHint /></div>
        <Field label="Phone (optional)"><Input type="tel" {...register('phone')} /></Field>
        <Field label="Entry" error={errors.entry_type?.message}><Select {...register('entry_type')}>{Object.entries(ENTRY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        {entry === 'PAID' && <Field label="Entry fee (₹)" error={errors.entry_fee?.message}><Input inputMode="decimal" {...register('entry_fee', { valueAsNumber: true })} /></Field>}
        <div className="sm:col-span-2"><Field label="Access restrictions (optional)"><Input placeholder="e.g. Customers only after 9 pm" {...register('access_notes')} /></Field></div>
        <div className="sm:col-span-2"><Field label="Description (optional)"><Textarea {...register('description')} /></Field></div>
      </div>

      <fieldset className="space-y-3"><legend className="text-sm font-semibold">Opening hours</legend>
        <label className="flex items-center gap-3 text-sm"><Switch label="Open 24 hours" checked={always} onCheckedChange={(v) => setValue('always_open', v)} />Open 24 hours</label>
        {!always && <div className="grid max-w-sm grid-cols-2 gap-3"><Field label="Opens"><Input type="time" {...register('open')} /></Field><Field label="Closes"><Input type="time" {...register('close')} /></Field></div>}
      </fieldset>

      <fieldset><legend className="text-sm font-semibold">Facilities</legend>
        <p className="mb-2 text-xs text-muted">Only mark what you know. “Not sure” is shown to travellers as Not verified.</p>
        <div className="divide-y divide-line rounded-lg border border-line">
          {FACILITY_TYPES.map((t) => (
            <div key={t} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"><span className="text-sm">{FACILITY_LABEL[t]}</span>
              <div role="radiogroup" aria-label={FACILITY_LABEL[t]} className="flex gap-1">{FAC_STATES.map((s) => <button key={s} type="button" role="radio" aria-checked={(fac[t] ?? 'NOT_VERIFIED') === s} onClick={() => setFac({ ...fac, [t]: s })}
                className={`rounded-md border px-2.5 py-1 text-xs ${(fac[t] ?? 'NOT_VERIFIED') === s ? 'border-brand bg-brand-50 font-semibold text-brand-700' : 'border-line'}`}>{FAC_TEXT[s]}</button>)}</div></div>
          ))}
        </div>
      </fieldset>
      <div><p className="mb-2 text-sm font-semibold">Photos</p><ImageDropzone files={photos} onChange={setPhotos} max={6} label="Upload washroom photos" /></div>
      <Button type="submit" size="lg" loading={isSubmitting}>{existing ? 'Save changes' : submitLabel}</Button>
    </form>
  )
}
