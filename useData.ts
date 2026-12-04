import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useTable<T = any>(table: string, options?: { select?: string; order?: string; ascending?: boolean; filters?: Record<string, string | number | boolean | null>; enabled?: boolean; key?: unknown[] }) {
  const { select = '*', order = 'created_at', ascending = false, filters, enabled = true, key = [] } = options || {}
  return useQuery<T[]>({
    queryKey: [table, select, order, ascending, filters, ...key],
    enabled,
    queryFn: async () => {
      let q = supabase.from(table).select(select)
      Object.entries(filters || {}).forEach(([k, v]) => { q = v === null ? q.is(k, null) : q.eq(k, v) })
      if (order) q = q.order(order, { ascending })
      const { data, error } = await q
      if (error) throw error
      return (data || []) as T[]
    },
  })
}
export function useInvalidate() {
  const qc = useQueryClient()
  return (...tables: string[]) => tables.forEach(t => qc.invalidateQueries({ queryKey: [t] }))
}
export async function removeRow(table: string, id: string) {
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) throw error
}
export function useSignedUrl(bucket: string, path?: string | null) {
  return useQuery({
    queryKey: ['signed-url', bucket, path], enabled: Boolean(path), staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null
      if (path.startsWith('http')) return path
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600)
      if (error) return null
      return data.signedUrl
    },
  })
}
