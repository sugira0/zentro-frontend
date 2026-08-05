import { FormEvent, useEffect, useState } from 'react'
import { CheckCircle2, CircleHelp, Clock3, LoaderCircle, Send, X } from 'lucide-react'
import { getJson, sendJson } from '../lib/api'

type Ticket = { id: string; subject: string; message: string; priority: string; status: string; created_at: string; resolved_at: string | null; resolution_note: string | null }
const priorities = [{ value: 'LOW', label: 'Low' }, { value: 'NORMAL', label: 'Normal' }, { value: 'HIGH', label: 'High' }, { value: 'URGENT', label: 'Urgent' }]

export function SupportDialog({ close }: { close: () => void }) {
  const [tickets, setTickets] = useState<Ticket[] | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState(false)
  const load = () => getJson<Ticket[]>('/api/support-requests').then(setTickets).catch(() => setTickets([]))
  useEffect(() => { load() }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('')
    const data = Object.fromEntries(new FormData(e.currentTarget).entries())
    try { await sendJson('/api/support-requests', 'POST', data); setSent(true); (e.target as HTMLFormElement).reset(); await load() }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to send your message') }
    finally { setBusy(false) }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-[3px]" onMouseDown={e => e.target === e.currentTarget && close()}>
   <div role="dialog" aria-modal="true" aria-labelledby="support-title" className="w-full max-w-xl overflow-hidden rounded-[22px] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_90px_rgba(15,35,30,.28)]">
    <div className="flex items-start justify-between border-b border-slate-200 bg-gradient-to-r from-white to-emerald-50/60 px-6 py-5"><div className="flex items-start gap-3"><div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><CircleHelp size={20} strokeWidth={2.4}/></div><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">Zentro support</p><h2 id="support-title" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">Contact support</h2><p className="mt-1 text-xs text-slate-500">Tell us what's wrong — the Zentro team will follow up.</p></div></div><button type="button" onClick={close} aria-label="Close dialog" className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"><X size={17}/></button></div>
    <div className="max-h-[65vh] overflow-y-auto p-6">
     {sent && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800"><CheckCircle2 size={16}/>Sent — we'll get back to you soon.</div>}
     <form onSubmit={submit} className="grid gap-4">
      <label><span className="mb-1.5 block text-xs font-bold text-slate-700">Subject <span className="text-red-500">*</span></span><input required name="subject" placeholder="Briefly describe the issue" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"/></label>
      <label><span className="mb-1.5 block text-xs font-bold text-slate-700">Message <span className="text-red-500">*</span></span><textarea required name="message" rows={4} placeholder="What happened? What were you trying to do?" className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"/></label>
      <label><span className="mb-1.5 block text-xs font-bold text-slate-700">Priority</span><select name="priority" defaultValue="NORMAL" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10">{priorities.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></label>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:opacity-60">{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Send size={16}/>} {busy ? 'Sending…' : 'Send to support'}</button>
     </form>
     {tickets && tickets.length > 0 && <div className="mt-6 border-t border-slate-100 pt-5">
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Your recent requests</h3>
      <div className="mt-3 space-y-2">{tickets.map(t => <div key={t.id} className="rounded-xl border border-slate-200 p-3"><div className="flex items-start justify-between gap-2"><b className="text-sm text-slate-900">{t.subject}</b><TicketStatus status={t.status}/></div><p className="mt-1 text-xs text-slate-500">{t.message}</p><p className="mt-2 flex items-center gap-1 text-[10px] text-slate-400"><Clock3 size={11}/>{new Date(t.created_at).toLocaleString()}</p>{t.resolution_note && <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800"><b>Support reply: </b>{t.resolution_note}</p>}</div>)}</div>
     </div>}
    </div>
   </div>
  </div>
}
function TicketStatus({ status }: { status: string }) {
  const tone: Record<string, string> = { OPEN: 'bg-amber-50 text-amber-700', IN_PROGRESS: 'bg-blue-50 text-blue-700', RESOLVED: 'bg-emerald-50 text-emerald-700', CLOSED: 'bg-slate-100 text-slate-500' }
  return <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${tone[status] || tone.CLOSED}`}>{status.replace('_', ' ')}</span>
}
