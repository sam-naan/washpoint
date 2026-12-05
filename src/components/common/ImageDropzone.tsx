import { useDropzone } from 'react-dropzone'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { IMAGE_TYPES, IMAGE_MAX_BYTES, validateImage } from '@/schemas'

export function ImageDropzone({ files, onChange, max = 4, label = 'Add photos' }: { files: File[]; onChange: (f: File[]) => void; max?: number; label?: string }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: IMAGE_TYPES, maxSize: IMAGE_MAX_BYTES, maxFiles: max,
    onDrop: (acc, rej) => {
      rej.forEach((r) => toast.error(`${r.file.name}: ${r.errors[0]?.message ?? 'rejected'}`))
      const ok = acc.filter((f) => { const e = validateImage(f); if (e) toast.error(`${f.name}: ${e}`); return !e })
      onChange([...files, ...ok].slice(0, max))
    },
  })
  return (
    <div>
      <div {...getRootProps()} className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-sm ${isDragActive ? 'border-brand bg-brand-50' : 'border-line bg-canvas'}`}>
        <input {...getInputProps()} aria-label={label} /><ImagePlus className="h-4 w-4 text-muted" aria-hidden />
        <span className="text-muted">{label} · JPG, PNG or WebP · max 5 MB · up to {max}</span>
      </div>
      {files.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <li key={i} className="relative h-16 w-16 overflow-hidden rounded-md border border-line">
              <img src={URL.createObjectURL(f)} alt={f.name} className="h-full w-full object-cover" />
              <button type="button" aria-label={`Remove ${f.name}`} className="absolute right-0.5 top-0.5 rounded bg-white/90 p-0.5" onClick={() => onChange(files.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
