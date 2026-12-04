import type { ReactNode } from 'react'
import { EmptyState, Spinner } from './ui'

export type Column<T> = { key: string; header: string; render?: (row: T) => ReactNode; className?: string }
export function DataTable<T extends { id?: string }>({ rows, columns, loading, empty, onRowClick }: { rows: T[]; columns: Column<T>[]; loading?: boolean; empty?: ReactNode; onRowClick?: (row: T) => void }) {
  if (loading) return <Spinner />
  if (!rows.length) return empty || <EmptyState />
  return <div className="scrollbar overflow-x-auto"><table className="table w-full border-collapse">
    <thead className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40"><tr>{columns.map(c => <th key={c.key} className={c.className}>{c.header}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map((row, i) => <tr key={row.id || i} onClick={() => onRowClick?.(row)} className={onRowClick ? 'cursor-pointer transition hover:bg-sky-50/60 dark:hover:bg-slate-800/60' : ''}>
      {columns.map(c => <td key={c.key} className={c.className}>{c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '—')}</td>)}
    </tr>)}</tbody>
  </table></div>
}
