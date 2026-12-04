import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useSignedUrl } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from './Toast'
import { Button } from './ui'

export function ImageInput({ bucket, value, onChange }: { bucket: string; value?: string | null; onChange: (path: string | null) => void }) {
  const { user } = useAuth(); const { toast } = useToast(); const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false); const { data: url } = useSignedUrl(bucket, value)
  async function upload(file?: File) {
    if (!file || !user) return
    if (!file.type.startsWith('image/')) return toast('Selecione um arquivo de imagem.', 'error')
    if (file.size > 5 * 1024 * 1024) return toast('A imagem deve ter no máximo 5 MB.', 'error')
    setUploading(true)
    const safe = file.name.normalize('NFD').replace(/[^a-zA-Z0-9._-]/g, '-')
    const path = `${user.id}/${crypto.randomUUID()}-${safe}`
    const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600' })
    setUploading(false)
    if (error) toast(error.message, 'error'); else onChange(path)
  }
  return <div className="flex items-center gap-4"><div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">{url ? <img src={url} className="h-full w-full object-cover" alt="Prévia"/> : <ImagePlus className="text-slate-400" size={25}/>}</div>
    <div className="flex flex-wrap gap-2"><input ref={input} type="file" accept="image/*" className="hidden" onChange={e => upload(e.target.files?.[0])}/><Button type="button" variant="secondary" loading={uploading} onClick={() => input.current?.click()}>{value ? 'Trocar foto' : 'Enviar foto'}</Button>{value && <Button type="button" variant="ghost" onClick={() => onChange(null)}><Trash2 size={15}/>Remover</Button>}</div></div>
}
