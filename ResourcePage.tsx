import { useMemo, useState, type ReactNode } from 'react'
import { Archive, Edit3, Plus, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from './Toast'
import { useInvalidate, useTable } from '@/hooks/useData'
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, SearchInput, Select, Textarea } from './ui'
import { DataTable, type Column } from './DataTable'
import { MemberSelect } from './MemberSelect'
import { ImageInput } from './ImageInput'
import { cn } from '@/lib/utils'

export type FieldConfig = {
  name: string; label: string; type?: 'text' | 'textarea' | 'number' | 'date' | 'datetime-local' | 'select' | 'checkbox' | 'color' | 'member' | 'tags' | 'password' | 'image'
  required?: boolean; bucket?: string; options?: { value: string; label: string }[]; hint?: string; placeholder?: string; step?: string; min?: number
}
type Props<T extends { id: string }> = {
  title: string; description?: string; table: string; select?: string; order?: string; ascending?: boolean
  columns: Column<T>[]; fields: FieldConfig[]; defaults?: Record<string, unknown>
  searchKeys?: string[]; emptyTitle?: string; emptyDescription?: string
  canCreate?: boolean; canEdit?: boolean; canDelete?: boolean
  transform?: (values: Record<string, any>, editing: T | null) => Record<string, any>
  extraActions?: (row: T, refresh: () => void) => ReactNode
  rowClick?: (row: T) => void
  filters?: Record<string, string | number | boolean | null>
  prepareEdit?: (row: T) => Record<string, any>
}

const emptyValue = (f: FieldConfig) => f.type === 'checkbox' ? false : f.type === 'number' ? '' : ''

export function ResourcePage<T extends { id: string }>({
  title, description, table, select = '*', order = 'created_at', ascending = false, columns, fields,
  defaults = {}, searchKeys = [], emptyTitle, emptyDescription, canCreate = true, canEdit = true,
  canDelete = false, transform, extraActions, rowClick, filters, prepareEdit,
}: Props<T>) {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const invalidate = useInvalidate()
  const { data = [], isLoading, error } = useTable<T>(table, { select, order, ascending, filters })
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [values, setValues] = useState<Record<string, any>>({})
  const [saving, setSaving] = useState(false)
  const isAdmin = profile?.role === 'admin'

  const rows = useMemo(() => {
    if (!search.trim()) return data
    const q = search.toLowerCase()
    return data.filter(row => searchKeys.some(k => String((row as any)[k] ?? '').toLowerCase().includes(q)))
  }, [data, search, searchKeys])

  function openNew() {
    const initial = { ...Object.fromEntries(fields.map(f => [f.name, emptyValue(f)])), ...defaults }
    setValues(initial); setEditing(null); setOpen(true)
  }
  function openEdit(row: T) {
    const base = prepareEdit ? prepareEdit(row) : row as any
    const initial = { ...Object.fromEntries(fields.map(f => [f.name, base[f.name] ?? emptyValue(f)])), ...defaults }
    fields.forEach(f => {
      if (f.type === 'datetime-local' && initial[f.name]) {
        const d = new Date(initial[f.name]); initial[f.name] = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      }
      if (f.type === 'tags' && Array.isArray(initial[f.name])) initial[f.name] = initial[f.name].join(', ')
    })
    setValues(initial); setEditing(row); setOpen(true)
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true)
    try {
      let payload: Record<string, any> = {}
      fields.forEach(f => {
        let v = values[f.name]
        if (f.type === 'checkbox') payload[f.name] = Boolean(v)
        else if (v === '' || v === undefined) payload[f.name] = null
        else if (f.type === 'number') payload[f.name] = Number(v)
        else if (f.type === 'tags') payload[f.name] = String(v).split(',').map(x => x.trim()).filter(Boolean)
        else if (f.type === 'datetime-local') payload[f.name] = new Date(v).toISOString()
        else payload[f.name] = v
      })
      if (transform) payload = transform(payload, editing)
      if (editing) {
        const { error } = await supabase.from(table).update(payload).eq('id', editing.id)
        if (error) throw error
      } else {
        if ('created_by' in (defaults as any) || ['events','championships','olympiads','projects','documents'].includes(table)) payload.created_by = user?.id
        const { error } = await supabase.from(table).insert(payload)
        if (error) throw error
      }
      toast(editing ? 'Alterações salvas.' : 'Cadastro criado com sucesso.')
      setOpen(false); invalidate(table)
    } catch (err: any) {
      const msg = err?.code === '23505' ? 'Já existe um cadastro com estes dados. Verifique possíveis duplicidades.' : err?.message || 'Não foi possível salvar.'
      toast(msg, 'error')
    } finally { setSaving(false) }
  }
  async function remove(row: T) {
    if (!confirm('Excluir definitivamente este registro? Esta ação não pode ser desfeita.')) return
    const { error } = await supabase.from(table).delete().eq('id', row.id)
    if (error) toast(error.message, 'error'); else { toast('Registro excluído.'); invalidate(table) }
  }
  async function archive(row: T) {
    if (!confirm('Arquivar este membro? O histórico será preservado e ele deixará de aparecer nas seleções.')) return
    const { error } = await supabase.from(table).update({ archived_at: new Date().toISOString() }).eq('id', row.id)
    if (error) toast(error.message, 'error'); else { toast('Membro arquivado.'); invalidate(table) }
  }

  const actionColumn: Column<T> = {
    key: '_actions', header: '', className: 'w-32 text-right', render: row => <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
      {extraActions?.(row, () => invalidate(table))}
      {canEdit && <button title="Editar" onClick={() => openEdit(row)} className="rounded-lg p-2 text-slate-500 hover:bg-sky-50 hover:text-[#1268b3] dark:hover:bg-slate-800"><Edit3 size={16}/></button>}
      {table === 'family_members' && isAdmin && !(row as any).archived_at && <button title="Arquivar" onClick={() => archive(row)} className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-slate-800"><Archive size={16}/></button>}
      {canDelete && isAdmin && <button title="Excluir" onClick={() => remove(row)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-slate-800"><Trash2 size={16}/></button>}
    </div>,
  }

  return <div className="fade-in">
    <PageHeader title={title} description={description} action={canCreate && <Button onClick={openNew}><Plus size={17}/>Novo</Button>} />
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-xs"><SearchInput value={search} onChange={setSearch} /></div>
        <span className="text-xs text-slate-500">{rows.length} {rows.length === 1 ? 'registro' : 'registros'}</span>
      </div>
      {error ? <EmptyState title="Não foi possível carregar" description={(error as Error).message} /> :
        <DataTable rows={rows} columns={[...columns, actionColumn]} loading={isLoading} onRowClick={rowClick}
          empty={<EmptyState title={emptyTitle || `Nenhum registro em ${title.toLowerCase()}`} description={emptyDescription || 'Cadastre o primeiro item para começar.'} action={canCreate && <Button onClick={openNew}><Plus size={16}/>Cadastrar</Button>} />} />}
    </Card>
    <Modal open={open} onClose={() => setOpen(false)} title={`${editing ? 'Editar' : 'Novo'} · ${title}`} size={fields.length > 6 ? 'lg' : 'md'}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {fields.map(f => <div key={f.name} className={cn(f.type === 'textarea' && 'sm:col-span-2')}>
          <Field label={f.label} required={f.required} hint={f.hint}>
            {f.type === 'textarea' ? <Textarea value={values[f.name] ?? ''} onChange={e => setValues(v => ({ ...v, [f.name]: e.target.value }))} required={f.required} placeholder={f.placeholder}/> :
             f.type === 'select' ? <Select value={values[f.name] ?? ''} onChange={e => setValues(v => ({ ...v, [f.name]: e.target.value }))} required={f.required}><option value="">Selecione…</option>{f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</Select> :
             f.type === 'member' ? <MemberSelect value={values[f.name]} onChange={id => setValues(v => ({ ...v, [f.name]: id }))} /> :
             f.type === 'image' ? <ImageInput bucket={f.bucket || 'avatars'} value={values[f.name]} onChange={path => setValues(v => ({ ...v, [f.name]: path }))} /> :
             f.type === 'checkbox' ? <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><input type="checkbox" checked={Boolean(values[f.name])} onChange={e => setValues(v => ({ ...v, [f.name]: e.target.checked }))} className="h-4 w-4 accent-[#1268b3]"/><span className="text-sm text-slate-600 dark:text-slate-300">{f.placeholder || 'Sim'}</span></label> :
             <Input type={f.type || 'text'} value={values[f.name] ?? ''} onChange={e => setValues(v => ({ ...v, [f.name]: e.target.value }))} required={f.required} placeholder={f.placeholder} step={f.step} min={f.min} />}
          </Field>
        </div>)}
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button type="submit" loading={saving}>Salvar</Button>
        </div>
      </form>
    </Modal>
  </div>
}
