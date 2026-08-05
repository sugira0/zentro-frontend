import { AlertTriangle, LoaderCircle, X } from 'lucide-react'
import { useState } from 'react'

export function ConfirmDialog({ title, message, confirmLabel = 'Delete', tone = 'light', danger = true, onConfirm, close }: { title: string; message: string; confirmLabel?: string; tone?: 'light' | 'dark'; danger?: boolean; onConfirm: () => Promise<void> | void; close: () => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function confirm() { setBusy(true); setError(''); try { await onConfirm(); close() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong') } finally { setBusy(false) } }

  if (tone === 'dark') return <div className="bm-overlay" onMouseDown={e => e.target === e.currentTarget && close()}>
   <div role="alertdialog" aria-modal="true" className="bm-dialog max-w-sm">
    <div className="flex items-start gap-3"><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${danger ? 'bg-[#4a1d1d] text-[#ff8a80]' : 'bg-[#113d63] text-[#5cadff]'}`}><AlertTriangle size={20}/></span><div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold">{title}</h2><p className="mt-1.5 text-sm text-[#a3bbb3]">{message}</p></div><button onClick={close} className="bm-icon"><X size={16}/></button></div>
    {error && <p className="mt-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="mt-5 flex justify-end gap-2 border-t border-[#285348] pt-4"><button type="button" onClick={close} className="bm-secondary">Cancel</button><button onClick={confirm} disabled={busy} className={danger ? 'bm-danger' : 'bm-primary'}>{busy && <LoaderCircle size={15} className="animate-spin"/>} {confirmLabel}</button></div>
   </div>
  </div>

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-[3px]" onMouseDown={e => e.target === e.currentTarget && close()}>
   <div role="alertdialog" aria-modal="true" className="w-full max-w-sm overflow-hidden rounded-[22px] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_90px_rgba(15,35,30,.28)]">
    <div className="p-6"><div className="flex items-start gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${danger ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}><AlertTriangle size={19}/></span><div className="min-w-0 flex-1"><h2 className="text-base font-extrabold text-slate-900">{title}</h2><p className="mt-1.5 text-sm text-slate-500">{message}</p></div></div>
     {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
    </div>
    <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4"><button type="button" onClick={close} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">Cancel</button><button onClick={confirm} disabled={busy} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg transition disabled:opacity-60 ${danger ? 'bg-red-600 shadow-red-600/20 hover:bg-red-700' : 'bg-emerald-700 shadow-emerald-700/20 hover:bg-emerald-800'}`}>{busy && <LoaderCircle size={15} className="animate-spin"/>} {confirmLabel}</button></div>
   </div>
  </div>
}
