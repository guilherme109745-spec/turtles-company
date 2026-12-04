import { useTable } from '@/hooks/useData'
import { Select } from './ui'

export type Member = { id: string; full_name: string; nickname?: string; birth_date?: string; photo_url?: string; user_id?: string; archived_at?: string; interests?: string[]; description?: string; notes?: string }
export function MemberSelect({ value, onChange, allowEmpty = true, linkedOnly = false, disabled }: { value?: string | null; onChange: (id: string) => void; allowEmpty?: boolean; linkedOnly?: boolean; disabled?: boolean }) {
  const { data = [], isLoading } = useTable<Member>('family_members', { order: 'full_name', ascending: true, filters: { archived_at: null } })
  const members = linkedOnly ? data.filter(m => m.user_id) : data
  return <Select value={value || ''} onChange={e => onChange(e.target.value)} disabled={disabled || isLoading}>
    {allowEmpty && <option value="">{isLoading ? 'Carregando…' : 'Selecione um membro'}</option>}
    {!allowEmpty && !value && <option value="">Selecione…</option>}
    {members.map(m => <option key={m.id} value={m.id}>{m.full_name}{m.nickname ? ` (${m.nickname})` : ''}{linkedOnly && !m.user_id ? ' — sem login' : ''}</option>)}
  </Select>
}
