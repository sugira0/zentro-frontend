import { useEffect, useState } from 'react'
import { Printer, X } from 'lucide-react'
import { formatMoney, getJson } from '../lib/api'

type Item = { name: string; quantity: number; unit_price: number }
type Proforma = {
  id: string; proforma_number: string; status: string; template: string
  customer_name: string; customer_email?: string; customer_phone?: string; customer_address?: string
  issued_at: string; valid_until: string; subtotal: number; discount: number; tax: number; total: number
  terms?: string; notes?: string; items: Item[]
}

export function ProformaPrintView({ proforma, businessName, close }: { proforma: Proforma; businessName: string; close: () => void }) {
  const [letterhead, setLetterhead] = useState<{ companyName?: string; address?: string; phone?: string; email?: string; website?: string }>({})
  useEffect(() => { getJson<Record<string, string>>('/api/settings').then(setLetterhead).catch(() => {}) }, [])
  const business = { name: letterhead.companyName || businessName, address: letterhead.address, phone: letterhead.phone, email: letterhead.email, website: letterhead.website }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm print:static print:bg-white print:p-0 print:backdrop-blur-none" onMouseDown={e => e.target === e.currentTarget && close()}>
    <style>{`@media print { body * { visibility: hidden } .proforma-print-area, .proforma-print-area * { visibility: visible } .proforma-print-area { position: absolute; inset: 0; } }`}</style>
    <section className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 print:hidden">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">{proforma.proforma_number}</p>
          <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">Proforma preview</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-md border border-emerald-800 bg-emerald-700 px-3.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-800"><Printer size={14}/> Print</button>
          <button onClick={close} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><X size={17}/></button>
        </div>
      </header>
      <div className="proforma-print-area overflow-y-auto p-8 print:p-0">
        {proforma.template === 'modern' ? <ModernTemplate proforma={proforma} business={business}/>
          : proforma.template === 'detailed' ? <DetailedTemplate proforma={proforma} business={business}/>
          : <ClassicTemplate proforma={proforma} business={business}/>}
      </div>
    </section>
  </div>
}

type Business = { name: string; address?: string; phone?: string; email?: string; website?: string }
const fmtDate = (value: string) => new Date(value).toLocaleDateString('en-RW', { year: 'numeric', month: 'short', day: 'numeric' })

function ClassicTemplate({ proforma: p, business: b }: { proforma: Proforma; business: Business }) {
  return <div className="mx-auto max-w-2xl border-2 border-slate-800 p-8 font-serif text-slate-900 print:border-0 print:p-6">
    <div className="border-b-2 border-slate-800 pb-4 text-center">
      <h1 className="text-2xl font-bold uppercase tracking-widest">Proforma Invoice</h1>
      <p className="mt-1 text-sm font-semibold">{b.name}</p>
      {b.address && <p className="text-xs text-slate-600">{b.address}</p>}
      <p className="text-xs text-slate-600">{[b.phone, b.email].filter(Boolean).join(' · ')}</p>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
      <div><b>No.</b> {p.proforma_number}<br/><b>Issued</b> {fmtDate(p.issued_at)}<br/><b>Valid until</b> {fmtDate(p.valid_until)}</div>
      <div className="text-right"><b>Bill to</b><br/>{p.customer_name}<br/>{p.customer_email}<br/>{p.customer_phone}</div>
    </div>
    <table className="mt-6 w-full border-collapse text-xs">
      <thead><tr className="border-y-2 border-slate-800"><th className="py-2 text-left">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit price</th><th className="py-2 text-right">Amount</th></tr></thead>
      <tbody>{p.items.map((item, i) => <tr key={i} className="border-b border-slate-300"><td className="py-2">{item.name}</td><td className="py-2 text-right">{item.quantity}</td><td className="py-2 text-right">{formatMoney(item.unit_price)}</td><td className="py-2 text-right">{formatMoney(item.unit_price * item.quantity)}</td></tr>)}</tbody>
    </table>
    <div className="ml-auto mt-4 w-56 space-y-1 text-xs">
      <div className="flex justify-between"><span>Subtotal</span><b>{formatMoney(p.subtotal)}</b></div>
      <div className="flex justify-between"><span>Discount</span><b>− {formatMoney(p.discount)}</b></div>
      <div className="flex justify-between"><span>Tax</span><b>{formatMoney(p.tax)}</b></div>
      <div className="flex justify-between border-t-2 border-slate-800 pt-1 text-sm"><b>Total</b><b>{formatMoney(p.total)}</b></div>
    </div>
    {p.terms && <p className="mt-6 text-[10px] text-slate-600"><b>Terms:</b> {p.terms}</p>}
    {p.notes && <p className="mt-1 text-[10px] text-slate-600"><b>Notes:</b> {p.notes}</p>}
    <p className="mt-6 text-center text-[9px] italic text-slate-500">This is a proforma invoice, not a demand for payment. Prices are valid until the date shown above.</p>
  </div>
}

function ModernTemplate({ proforma: p, business: b }: { proforma: Proforma; business: Business }) {
  return <div className="mx-auto max-w-2xl text-slate-900">
    <div className="flex items-start justify-between rounded-t-xl bg-emerald-700 px-8 py-6 text-white print:rounded-none">
      <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-100">Proforma</p><h1 className="mt-1 text-2xl font-extrabold">{p.proforma_number}</h1></div>
      <div className="text-right text-xs text-emerald-50"><b className="block text-sm">{b.name}</b>{b.address}<br/>{[b.phone, b.email].filter(Boolean).join(' · ')}</div>
    </div>
    <div className="grid grid-cols-3 gap-4 border border-t-0 border-slate-200 px-8 py-5 text-xs">
      <div><p className="font-bold text-slate-400">Issued</p><p className="mt-1 font-semibold">{fmtDate(p.issued_at)}</p></div>
      <div><p className="font-bold text-slate-400">Valid until</p><p className="mt-1 font-semibold">{fmtDate(p.valid_until)}</p></div>
      <div><p className="font-bold text-slate-400">Billed to</p><p className="mt-1 font-semibold">{p.customer_name}</p><p className="text-slate-500">{p.customer_email}</p></div>
    </div>
    <div className="border-x border-slate-200 px-8 py-4">
      <table className="w-full text-xs"><thead><tr className="text-left text-[10px] font-bold uppercase text-slate-400"><th className="pb-2">Item</th><th className="pb-2 text-right">Qty</th><th className="pb-2 text-right">Price</th><th className="pb-2 text-right">Amount</th></tr></thead>
        <tbody>{p.items.map((item, i) => <tr key={i} className="border-t border-slate-100"><td className="py-2.5">{item.name}</td><td className="py-2.5 text-right">{item.quantity}</td><td className="py-2.5 text-right">{formatMoney(item.unit_price)}</td><td className="py-2.5 text-right font-semibold">{formatMoney(item.unit_price * item.quantity)}</td></tr>)}</tbody>
      </table>
      <div className="ml-auto mt-4 w-56 space-y-1.5 text-xs">
        <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{formatMoney(p.subtotal)}</span></div>
        <div className="flex justify-between text-slate-500"><span>Discount</span><span>− {formatMoney(p.discount)}</span></div>
        <div className="flex justify-between text-slate-500"><span>Tax</span><span>{formatMoney(p.tax)}</span></div>
        <div className="flex justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm font-extrabold text-emerald-800"><span>Total</span><span>{formatMoney(p.total)}</span></div>
      </div>
    </div>
    <div className="rounded-b-xl border border-t-0 border-slate-200 bg-slate-50 px-8 py-4 text-[10px] text-slate-500 print:rounded-none">
      {p.terms && <p><b className="text-slate-700">Terms:</b> {p.terms}</p>}
      {p.notes && <p className="mt-1"><b className="text-slate-700">Notes:</b> {p.notes}</p>}
      <p className="mt-2 italic">Preliminary quote only — not a request for payment.</p>
    </div>
  </div>
}

function DetailedTemplate({ proforma: p, business: b }: { proforma: Proforma; business: Business }) {
  return <div className="mx-auto max-w-2xl text-slate-900">
    <div className="flex items-start justify-between border-b-4 border-slate-900 pb-4">
      <div><h1 className="text-xl font-extrabold uppercase">Proforma Invoice</h1><p className="mt-1 text-xs text-slate-500">{p.proforma_number} · Status: {p.status}</p></div>
      <div className="text-right text-xs"><b className="block">{b.name}</b>{b.address}<br/>{b.phone}<br/>{b.email}</div>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-6 text-xs">
      <div className="rounded-lg border border-slate-200 p-3"><p className="text-[10px] font-bold uppercase text-slate-400">Quote details</p><p className="mt-1">Issued: <b>{fmtDate(p.issued_at)}</b></p><p>Valid until: <b>{fmtDate(p.valid_until)}</b></p></div>
      <div className="rounded-lg border border-slate-200 p-3"><p className="text-[10px] font-bold uppercase text-slate-400">Customer</p><p className="mt-1 font-semibold">{p.customer_name}</p><p>{p.customer_email}</p><p>{p.customer_phone}</p><p>{p.customer_address}</p></div>
    </div>
    <table className="mt-5 w-full border border-slate-200 text-xs">
      <thead><tr className="bg-slate-100 text-left text-[10px] font-bold uppercase text-slate-500"><th className="px-3 py-2">#</th><th className="px-3 py-2">Description</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Unit price</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
      <tbody>{p.items.map((item, i) => <tr key={i} className="border-t border-slate-200"><td className="px-3 py-2 text-slate-400">{i + 1}</td><td className="px-3 py-2">{item.name}</td><td className="px-3 py-2 text-right">{item.quantity}</td><td className="px-3 py-2 text-right">{formatMoney(item.unit_price)}</td><td className="px-3 py-2 text-right font-semibold">{formatMoney(item.unit_price * item.quantity)}</td></tr>)}</tbody>
    </table>
    <div className="mt-4 grid grid-cols-2 gap-6">
      <div className="space-y-2 text-[10px] text-slate-600">
        {p.terms && <div><b className="block text-slate-800">Terms & Conditions</b>{p.terms}</div>}
        {p.notes && <div><b className="block text-slate-800">Notes</b>{p.notes}</div>}
        <div><b className="block text-slate-800">Validity</b>This quotation is valid until {fmtDate(p.valid_until)} and is subject to change thereafter.</div>
      </div>
      <div className="ml-auto w-full space-y-1.5 rounded-lg border border-slate-200 p-4 text-xs">
        <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><b>{formatMoney(p.subtotal)}</b></div>
        <div className="flex justify-between"><span className="text-slate-500">Discount</span><b>− {formatMoney(p.discount)}</b></div>
        <div className="flex justify-between"><span className="text-slate-500">Tax</span><b>{formatMoney(p.tax)}</b></div>
        <div className="flex justify-between border-t border-slate-300 pt-2 text-base"><b>Total due if accepted</b><b>{formatMoney(p.total)}</b></div>
      </div>
    </div>
  </div>
}
