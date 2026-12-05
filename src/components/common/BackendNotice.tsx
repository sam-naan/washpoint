import { AlertTriangle } from 'lucide-react'
import { backendConfigured } from '@/lib/env'
export function BackendNotice() {
  if (backendConfigured) return null
  return (
    <div role="alert" className="flex items-start gap-2 border-b border-warning/40 bg-warning/10 px-4 py-2 text-sm">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
      <span>Supabase is not configured. Copy <code className="rounded bg-black/5 px-1">.env.example</code> to <code className="rounded bg-black/5 px-1">.env</code> and add your project keys (see README).</span>
    </div>
  )
}
