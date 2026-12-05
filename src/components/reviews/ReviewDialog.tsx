import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button, Field, Modal, StarInput, Textarea } from '@/components/ui'
import { ImageDropzone } from '@/components/common/ImageDropzone'
import { reviewSchema } from '@/schemas'
import { submitReview } from '@/services/community'
import { useAuth } from '@/hooks/useAuth'

export function ReviewDialog({ washroomId, open, onOpenChange }: { washroomId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { session } = useAuth()
  const qc = useQueryClient()
  const [v, setV] = useState({ cleanliness_rating: 0, maintenance_rating: 0, water_rating: 0, comment: '' })
  const [photos, setPhotos] = useState<File[]>([])
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    const p = reviewSchema.safeParse(v)
    if (!p.success) { setErrs(Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message]))); return }
    setErrs({}); setBusy(true)
    try {
      await submitReview({ washroom_id: washroomId, user_id: session!.user.id, ...p.data, comment: p.data.comment || undefined }, photos)
      toast.success('Thanks — your review is live.')
      qc.invalidateQueries({ queryKey: ['washroom', washroomId] }); qc.invalidateQueries({ queryKey: ['reviews', washroomId] })
      onOpenChange(false); setV({ cleanliness_rating: 0, maintenance_rating: 0, water_rating: 0, comment: '' }); setPhotos([])
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Rate this washroom" description="Share what you found. Your review is public with your display name.">
      <div className="space-y-4">
        {(['cleanliness_rating', 'maintenance_rating', 'water_rating'] as const).map((k) => (
          <Field key={k} label={{ cleanliness_rating: 'Cleanliness', maintenance_rating: 'Maintenance', water_rating: 'Water availability' }[k]} error={errs[k]}>
            <StarInput value={v[k]} onChange={(n) => setV({ ...v, [k]: n })} label={k} />
          </Field>
        ))}
        <Field label="Comment (optional)" error={errs.comment}><Textarea maxLength={1500} value={v.comment} onChange={(e) => setV({ ...v, comment: e.target.value })} /></Field>
        <ImageDropzone files={photos} onChange={setPhotos} />
        <Button className="w-full" onClick={submit} loading={busy}>Submit review</Button>
      </div>
    </Modal>
  )
}
