import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from './useAuth'
import { savedIds, toggleSaved } from '@/services/washrooms'

export function useSaved() {
  const { session } = useAuth(); const qc = useQueryClient(); const nav = useNavigate()
  const uid = session?.user.id
  const q = useQuery({ queryKey: ['savedIds', uid], queryFn: () => savedIds(uid!), enabled: !!uid })
  const ids = new Set(q.data ?? [])
  const toggle = async (id: string) => {
    if (!uid) { toast('Log in to save washrooms'); nav('/login'); return }
    try { await toggleSaved(uid, id, ids.has(id)); qc.invalidateQueries({ queryKey: ['savedIds', uid] }); qc.invalidateQueries({ queryKey: ['saved', uid] }) }
    catch (e) { toast.error((e as Error).message) }
  }
  return { isSaved: (id: string) => ids.has(id), toggle }
}
