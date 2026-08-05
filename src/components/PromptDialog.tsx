import { FormEvent, useState } from 'react'
import { LoaderCircle, X } from 'lucide-react'

export function PromptDialog({ title, message, label, placeholder, defaultValue = '', submitLabel = 'Save', required = false, tone = 'light', close, onSubmit }: { title: string; message?: string; label: string; placeholder?: string; defaultValue?: string; submitLabel?: string; required?: boolean; tone?: 'light' | 'dark'; close: () => void; onSubmit: (value: string) => Promise<void> | void }) {
  const [value, setValue] = useState(defaultValue), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setError(''); try { await onSubmit(value); close() } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong') } finally { setBusy(false) } }

  if (tone === 'dark') return <div className="bm-overlay" onMouseDown={e => e.target === e.currentTarget && close()}>
   <form onSubmit={submit} className="bm-dialog max-w-sm">
    <div className="flex items-start justify-between"><div><h2 className="text-lg font-extrabold">{title}</h2>{message && <p className="mt-1 text-sm text-[#a3bbb3]">{message}</p>}</div><button type="button" onClick={close} className="bm-icon"><X size={16}/></button></div>
    <label className="mt-4 block"><span className="bm-label">{label}</span><input autoFocus required={required} value={value} onChange={e => setValue(e.target.value)} placeholder={placeholder} className="bm-input"/></label>
    {error && <p className="mt-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="mt-5 flex justify-end gap-2 border-t border-[#285348] pt-4"><button type="button" onClick={close} className="bm-secondary">Cancel</button><button disabled={busy} className="bm-primary">{busy && <LoaderCircle size={15} className="animate-spin"/>} {submitLabel}</button></div>
   </form>
  </div>

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-[3px]" onMouseDown={e => e.target === e.currentTarget && close()}>
   <form onSubmit={submit} role="dialog" aria-modal="true" className="w-full max-w-sm overflow-hidden rounded-[22px] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_90px_rgba(15,35,30,.28)]">
    <div className="p-6"><div className="flex items-start justify-between"><div><h2 className="text-base font-extrabold text-slate-900">{title}</h2>{message && <p className="mt-1.5 text-sm text-slate-500">{message}</p>}</div><button type="button" onClick={close} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16}/></button></div>
     <label className="mt-4 block"><span className="mb-1.5 block text-xs font-bold text-slate-700">{label}</span><input autoFocus required={required} value={value} onChange={e => setValue(e.target.value)} placeholder={placeholder} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"/></label>
     {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
    </div>
    <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4"><button type="button" onClick={close} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">Cancel</button><button disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin"/>} {submitLabel}</button></div>
   </form>
  </div>
}
