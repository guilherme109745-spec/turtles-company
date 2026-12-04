import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

type Toast = { id: number; message: string; type: 'success' | 'error' }
const ToastContext = createContext<{ toast: (message: string, type?: 'success' | 'error') => void }>({ toast: () => {} })
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const toast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random()
    setItems(x => [...x, { id, message, type }])
    setTimeout(() => setItems(x => x.filter(i => i.id !== id)), 5000)
  }, [])
  return <ToastContext.Provider value={{ toast }}>
    {children}
    <div className="fixed bottom-4 right-4 z-[100] flex w-[min(390px,calc(100vw-2rem))] flex-col gap-2">
      {items.map(t => <div key={t.id} className="fade-in flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        {t.type === 'success' ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={20}/> : <AlertCircle className="mt-0.5 shrink-0 text-rose-500" size={20}/>}
        <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{t.message}</p>
        <button onClick={() => setItems(x => x.filter(i => i.id !== t.id))}><X size={16}/></button>
      </div>)}
    </div>
  </ToastContext.Provider>
}
export const useToast = () => useContext(ToastContext)
