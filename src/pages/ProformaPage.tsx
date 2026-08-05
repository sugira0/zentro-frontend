import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Clock3, Eye, FileSignature, MoreVertical, Plus, Search, Send, ShoppingCart, Trash2, X, XCircle } from 'lucide-react'
import { formatMoney, getJson, sendJson } from '../lib/api'
import { ProformaPrintView } from '../components/ProformaPrintView'
import type { Product } from '../types'

type Item = { name: string; quantity: number; unit_price: number; menu_item_id: number | null }
type Proforma = {
  id: string; proforma_number: string; status: string; template: string
  customer_name: string; customer_email?: string; customer_phone?: string; customer_address?: string
  issued_at: string; valid_until: string; subtotal: number; discount: number; tax: number; total: number
  terms?: string; notes?: string; items?: Item[]
}
type Data = { items: Proforma[]; summary: Record<string, number> }

const PAGE_SIZE = 10
const templates = [
  { id: 'classic', label: 'Classic', note: 'Traditional bordered layout' },
  { id: 'modern', label: 'Modern', note: 'Clean layout with accent color' },
  { id: 'detailed', label: 'Detailed', note: 'Itemized with terms & tax breakdown' },
]

export function ProformaPage({ data, products, businessName, refresh }: { data: Data; products: Product[]; businessName: string; refresh: () => void }) {
  const rows = data.items || []
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<Proforma | null>(null)

  const filtered = useMemo(() => rows.filter(x =>
    (status === 'ALL' || x.status === status) &&
    `${x.proforma_number} ${x.customer_name} ${x.customer_email || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [rows, query, status])
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE)
  const s = data.summary || {}

  async function updateStatus(row: Proforma, next: string) {
    setMenu(null)
    try { await sendJson(`/api/proforma/${row.id}`, 'PATCH', { status: next }); setMessage(`${row.proforma_number} marked as ${next.toLowerCase()}`); refresh() }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not update proforma') }
  }
  async function convert(row: Proforma) {
    setMenu(null)
    try { const result = await sendJson<{ orderNumber: number }>(`/api/proforma/${row.id}/convert`, 'POST'); setMessage(`${row.proforma_number} converted to Sales Order SO-${result.orderNumber}`); refresh() }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not convert this proforma to an order') }
  }
  async function remove(row: Proforma) {
    setMenu(null)
    try { await sendJson(`/api/proforma/${row.id}`, 'DELETE'); setMessage(`${row.proforma_number} deleted`); refresh() }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not delete proforma') }
  }
  async function openPreview(row: Proforma) {
    setMenu(null)
    try { const full = await getJson<Proforma>(`/api/proforma/${row.id}`); setPreview(full) }
    catch { setMessage('Could not load proforma details') }
  }

  return <div className="space-y-5 text-slate-900">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-black">Proforma</h1><p className="mt-1 text-xs text-slate-500">Create preliminary quotes for customers before a sale is confirmed.</p></div>
      <button onClick={() => setCreating(true)} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-800"><FileSignature size={15}/> New Proforma</button>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Metric label="Draft" value={s.draft || 0} tone="slate"/>
      <Metric label="Sent" value={s.sent || 0} tone="blue"/>
      <Metric label="Accepted" value={s.accepted || 0} tone="green"/>
      <Metric label="Expired" value={s.expired || 0} tone="red"/>
      <Metric label="Converted to orders" value={s.converted || 0} tone="amber"/>
    </div>

    {message && <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"><span>{message}</span><button onClick={() => setMessage('')}><X size={14}/></button></div>}

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
        <label className="flex min-w-56 flex-1 items-center rounded-xl border border-slate-200 px-3 focus-within:border-emerald-500"><Search size={16} className="text-slate-400"/><input value={query} onChange={e => { setQuery(e.target.value); setPage(1) }} placeholder="Search number, customer or email…" className="w-full px-3 py-2.5 text-xs outline-none"/></label>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-emerald-500">
          <option value="ALL">All statuses</option>{['DRAFT', 'SENT', 'ACCEPTED', 'EXPIRED', 'CONVERTED', 'CANCELLED'].map(x => <option key={x}>{x}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr>{['Number', 'Customer', 'Issued', 'Valid until', 'Status', 'Total', 'Actions'].map(h => <th key={h} className="px-4 py-4">{h}</th>)}</tr></thead>
          <tbody>{visible.map(x => <tr key={x.id} className="border-b border-slate-100 hover:bg-emerald-50/30">
            <td className="px-4 py-3.5 font-bold text-emerald-700">{x.proforma_number}</td>
            <td className="px-4 py-3.5"><b className="block">{x.customer_name}</b><span className="text-[10px] text-slate-400">{x.customer_email}</span></td>
            <td className="px-4 py-3.5 text-slate-500">{new Date(x.issued_at).toLocaleDateString()}</td>
            <td className="px-4 py-3.5 text-slate-500">{new Date(x.valid_until).toLocaleDateString()}</td>
            <td className="px-4 py-3.5"><ProformaStatus value={x.status}/></td>
            <td className="px-4 py-3.5 font-bold tabular-nums">{formatMoney(x.total)}</td>
            <td className="relative px-4 py-3.5">
              <button onClick={() => setMenu(menu === x.id ? null : x.id)} className="grid size-8 place-items-center rounded-lg border border-slate-200"><MoreVertical size={14}/></button>
              {menu === x.id && <div className="absolute right-4 top-11 z-20 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button onClick={() => openPreview(x)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-slate-50"><Eye size={13}/> View & print</button>
                {x.status === 'DRAFT' && <button onClick={() => updateStatus(x, 'SENT')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-blue-50"><Send size={13}/> Mark as sent</button>}
                {['DRAFT', 'SENT'].includes(x.status) && <button onClick={() => updateStatus(x, 'ACCEPTED')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-emerald-50"><CheckCircle2 size={13}/> Mark as accepted</button>}
                {x.status === 'ACCEPTED' && <button onClick={() => convert(x)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-emerald-700 hover:bg-emerald-50"><ShoppingCart size={13}/> Convert to order</button>}
                {!['CONVERTED', 'CANCELLED'].includes(x.status) && <button onClick={() => updateStatus(x, 'CANCELLED')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"><XCircle size={13}/> Cancel</button>}
                {x.status === 'DRAFT' && <button onClick={() => remove(x)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"><Trash2 size={13}/> Delete</button>}
              </div>}
            </td>
          </tr>)}</tbody>
        </table>
        {!visible.length && <div className="p-14 text-center text-sm text-slate-500">No proforma quotes match these filters.</div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-slate-500">
        <span>Showing {filtered.length ? (Math.min(page, pages) - 1) * PAGE_SIZE + 1 : 0} to {Math.min(Math.min(page, pages) * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
        <div className="flex items-center gap-2"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft size={14}/></button><span className="rounded-lg border border-emerald-500 bg-emerald-50 px-3 py-2 font-bold text-emerald-700">{Math.min(page, pages)}</span><span>of {pages}</span><button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight size={14}/></button></div>
      </div>
    </section>

    {creating && <ProformaCreate products={products} close={() => setCreating(false)} saved={() => { setCreating(false); setMessage('Proforma created successfully'); refresh() }}/>}
    {preview && <ProformaPrintView proforma={preview as any} businessName={businessName} close={() => setPreview(null)}/>}
  </div>
}

function Metric({ label, value, tone }: { label: string; value: number; tone: 'slate' | 'blue' | 'green' | 'red' | 'amber' }) {
  const colors: Record<string, string> = { slate: 'bg-slate-100 text-slate-600', blue: 'bg-blue-50 text-blue-600', green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-600' }
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold text-slate-500">{label}</p><p className="mt-2 text-lg font-black">{value}</p><span className={`mt-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold ${colors[tone]}`}><Clock3 size={10}/> Live</span></article>
}

function ProformaStatus({ value }: { value: string }) {
  const colors: Record<string, string> = { DRAFT: 'bg-slate-100 text-slate-600', SENT: 'bg-blue-50 text-blue-700', ACCEPTED: 'bg-emerald-50 text-emerald-700', EXPIRED: 'bg-red-50 text-red-600', CONVERTED: 'bg-amber-50 text-amber-700', CANCELLED: 'bg-red-100 text-red-700' }
  return <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold ${colors[value] || 'bg-slate-100 text-slate-600'}`}><span className="size-1.5 rounded-full bg-current"/>{value[0] + value.slice(1).toLowerCase()}</span>
}

type DraftItem = { menuItemId: number | null; name: string; quantity: number; unitPrice: number }

function ProformaCreate({ products, close, saved }: { products: Product[]; close: () => void; saved: () => void }) {
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [items, setItems] = useState<DraftItem[]>([{ menuItemId: null, name: '', quantity: 1, unitPrice: 0 }])
  const [discount, setDiscount] = useState(0)
  const [tax, setTax] = useState(0)
  const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10))
  const [terms, setTerms] = useState('Prices are valid until the date shown above. Goods remain the property of the seller until paid in full.')
  const [notes, setNotes] = useState('')
  const [template, setTemplate] = useState('classic')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const subtotal = items.reduce((n, x) => n + x.quantity * x.unitPrice, 0)
  const total = Math.max(0, subtotal - discount) + tax

  function setItem(index: number, patch: Partial<DraftItem>) { setItems(current => current.map((x, i) => i === index ? { ...x, ...patch } : x)) }
  function pickProduct(index: number, productId: string) {
    const product = products.find(p => String(p.id) === productId)
    setItem(index, { menuItemId: product?.id ?? null, name: product?.name || '', unitPrice: product?.price ?? 0 })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const validItems = items.filter(x => x.name.trim() && x.quantity > 0)
    if (!customerName.trim() || !validItems.length) { setError('Customer name and at least one item are required'); return }
    setBusy(true); setError('')
    try {
      await sendJson('/api/proforma', 'POST', {
        customerName, customerEmail, customerPhone, customerAddress,
        items: validItems.map(x => ({ menuItemId: x.menuItemId, name: x.name, quantity: x.quantity, unitPrice: x.unitPrice })),
        discount, tax, validUntil, terms, notes, template,
      })
      saved()
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create proforma') }
    finally { setBusy(false) }
  }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm" onMouseDown={e => e.target === e.currentTarget && close()}>
    <form onSubmit={submit} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
      <div className="flex items-start justify-between">
        <div><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Sales workflow</p><h2 className="mt-1 text-xl font-black">New Proforma</h2><p className="mt-1 text-xs text-slate-500">Prepare a preliminary quote for a customer before the sale is confirmed.</p></div>
        <button type="button" onClick={close} className="grid size-9 place-items-center rounded-xl border border-slate-200"><X size={16}/></button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold">Customer name *</span><input required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Customer or business name" className="field bg-white"/></label>
        <label><span className="mb-1 block text-xs font-bold">Email</span><input type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} className="field bg-white"/></label>
        <label><span className="mb-1 block text-xs font-bold">Phone</span><input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="field bg-white"/></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold">Address</span><input value={customerAddress} onChange={e => setCustomerAddress(e.target.value)} className="field bg-white"/></label>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold">Items</span><button type="button" onClick={() => setItems([...items, { menuItemId: null, name: '', quantity: 1, unitPrice: 0 }])} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:border-emerald-300"><Plus size={13}/> Add item</button></div>
        <div className="space-y-2">
          {items.map((item, i) => <div key={i} className="grid grid-cols-[1fr_1fr_70px_100px_28px] gap-2 rounded-xl border border-slate-200 p-2">
            <select value={item.menuItemId ?? ''} onChange={e => pickProduct(i, e.target.value)} className="field bg-white text-[11px]"><option value="">Custom item…</option>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <input value={item.name} onChange={e => setItem(i, { name: e.target.value })} placeholder="Item description" className="field bg-white text-[11px]"/>
            <input type="number" min="1" value={item.quantity} onChange={e => setItem(i, { quantity: Math.max(1, Number(e.target.value) || 1) })} className="field bg-white text-[11px]"/>
            <input type="number" min="0" value={item.unitPrice} onChange={e => setItem(i, { unitPrice: Math.max(0, Number(e.target.value) || 0) })} className="field bg-white text-[11px]"/>
            <button type="button" disabled={items.length === 1} onClick={() => setItems(items.filter((_, x) => x !== i))} className="grid place-items-center rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 disabled:opacity-30"><Trash2 size={13}/></button>
          </div>)}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label><span className="mb-1 block text-xs font-bold">Discount (RWF)</span><input type="number" min="0" value={discount} onChange={e => setDiscount(Math.max(0, Number(e.target.value) || 0))} className="field bg-white"/></label>
        <label><span className="mb-1 block text-xs font-bold">Tax (RWF)</span><input type="number" min="0" value={tax} onChange={e => setTax(Math.max(0, Number(e.target.value) || 0))} className="field bg-white"/></label>
        <label><span className="mb-1 block text-xs font-bold">Valid until *</span><input required type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className="field bg-white"/></label>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label><span className="mb-1 block text-xs font-bold">Terms</span><textarea value={terms} onChange={e => setTerms(e.target.value)} rows={2} className="field bg-white"/></label>
        <label><span className="mb-1 block text-xs font-bold">Notes</span><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="field bg-white"/></label>
      </div>

      <div className="mt-4">
        <span className="mb-2 block text-xs font-bold">Print template</span>
        <div className="grid gap-2 sm:grid-cols-3">
          {templates.map(t => <button type="button" key={t.id} onClick={() => setTemplate(t.id)} className={`rounded-xl border p-3 text-left transition ${template === t.id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}><b className="block text-xs">{t.label}</b><span className="mt-1 block text-[10px] text-slate-500">{t.note}</span></button>)}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm">
        <span className="text-slate-500">Subtotal {formatMoney(subtotal)} · Discount − {formatMoney(discount)} · Tax {formatMoney(tax)}</span>
        <b className="text-base">{formatMoney(total)}</b>
      </div>

      {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={close} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold">Cancel</button><button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Create proforma'}</button></div>
    </form>
  </div>
}
