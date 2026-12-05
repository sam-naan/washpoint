import { useState } from 'react'
import { toast } from 'sonner'
import { Button, Field, Modal, Select, Textarea } from '@/components/ui'
import { reportSchema } from '@/schemas'
import { submitReport } from '@/services/community'
import { useAuth } from '@/hooks/useAuth'
import { REPORT_LABEL, type ReportType } from '@/types'

export function ReportDialog({ washroomId, reviewId, open, onOpenChange }: { washroomId?: string; reviewId?: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { session } = useAuth()
  const [type, setType] = useState<ReportType>(reviewId ? 'FAKE_REVIEW' : 'OUTDATED_INFORMATION')
  const [desc, setDesc] = useState(''); const [busy, setBusy] = useState(false)
  const types = (Object.keys(REPORT_LABEL) as ReportType[]).filter((t) => (reviewId ? t === 'FAKE_REVIEW' || t === 'INAPPROPRIATE_PHOTO' : t !== 'FAKE_REVIEW'))
  const submit = async () => {
    const p = reportSchema.safeParse({ report_type: type, description: desc })
    if (!p.success) return toast.error(p.error.issues[0].message)
    setBusy(true)
    try { await submitReport({ user_id: session!.user.id, washroom_id: washroomId, review_id: reviewId, ...p.data, description: p.data.description || undefined }); toast.success('Report sent to our moderators.'); onOpenChange(false); setDesc('') }
    catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Report an issue" description="Reports are reviewed by WASHPOINT administrators.">
      <div className="space-y-4">
        <Field label="What is wrong?"><Select value={type} onChange={(e) => setType(e.target.value as ReportType)}>{types.map((t) => <option key={t} value={t}>{REPORT_LABEL[t]}</option>)}</Select></Field>
        <Field label="Details (optional)"><Textarea maxLength={1500} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        <Button className="w-full" onClick={submit} loading={busy}>Send report</Button>
      </div>
    </Modal>
  )
}
