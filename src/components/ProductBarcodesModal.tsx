import { useMemo, useState } from 'react'
import { Barcode, LoaderCircle, Printer, RefreshCcw, Search, X } from 'lucide-react'
import { sendJson } from '../lib/api'
import { barcodeSvg, makeBarcode } from '../lib/barcode'
import type { Product } from '../types'

type CatalogProduct = Product & Record<string, any>

export function ProductBarcodesModal({ products, close, refresh }: { products: CatalogProduct[]; close: () => void; refresh: () => void }) {
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | number | null>(null)
  const filtered = useMemo(() => products.filter(item =>
    `${item.name} ${item.sku} ${item.barcode || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [products, query])
  const missing = products.filter(item => !item.barcode)

  async function generate(item: CatalogProduct) {
    setBusyId(item.id)
    try { await sendJson(`/api/products/${item.id}`, 'PATCH', { barcode: makeBarcode(item.category) }); refresh() }
    finally { setBusyId(null) }
  }
  async function generateAllMissing() {
    setBusyId('all')
    try { for (const item of missing) await sendJson(`/api/products/${item.id}`, 'PATCH', { barcode: makeBarcode(item.category) }); refresh() }
    finally { setBusyId(null) }
  }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm print:static print:bg-white print:p-0 print:backdrop-blur-none" onMouseDown={e => e.target === e.currentTarget && close()}>
    <style>{`@media print { body * { visibility: hidden } .barcode-print-area, .barcode-print-area * { visibility: visible } .barcode-print-area { position: absolute; inset: 0; } }`}</style>
    <section className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 print:hidden">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">Inventory</p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">Product Barcodes</h2>
          <p className="mt-1 text-xs text-slate-500">Every product's barcode in one place — search, print labels, or generate one for items that don't have it yet.</p>
        </div>
        <button onClick={close} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><X size={17}/></button>
      </header>
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-6 py-3 print:hidden">
        <label className="relative min-w-[240px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by product name, SKU or barcode..." className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs font-semibold outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"/></label>
        {missing.length > 0 && <button disabled={busyId !== null} onClick={generateAllMissing} className="flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-[11px] font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-60">{busyId === 'all' ? <LoaderCircle size={14} className="animate-spin"/> : <RefreshCcw size={14}/>} Generate {missing.length} missing</button>}
        <button onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-md border border-emerald-800 bg-emerald-700 px-3.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-800"><Printer size={14}/> Print labels</button>
      </div>
      <div className="barcode-print-area overflow-y-auto p-6">
        {!filtered.length && <div className="grid min-h-52 place-items-center text-center"><div><Barcode size={36} className="mx-auto text-slate-300"/><b className="mt-3 block text-sm">No products match your search</b></div></div>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
          {filtered.map(item => <BarcodeLabel key={item.id} item={item} busy={busyId === item.id} onGenerate={() => generate(item)}/>)}
        </div>
      </div>
    </section>
  </div>
}

function BarcodeLabel({ item, busy, onGenerate }: { item: CatalogProduct; busy: boolean; onGenerate: () => void }) {
  return <div className="break-inside-avoid rounded-lg border border-slate-200 p-3 text-center shadow-sm print:border print:shadow-none">
    <b className="block truncate text-[11px] font-bold text-slate-900">{item.name}</b>
    <p className="mt-0.5 font-mono text-[9px] text-slate-500">{item.sku}</p>
    {item.barcode
      ? <div className="mt-2" dangerouslySetInnerHTML={{ __html: barcodeSvg(item.barcode) }}/>
      : <div className="mt-3 flex flex-col items-center gap-2 py-4 print:hidden">
          <span className="text-[10px] font-semibold text-slate-400">No barcode yet</span>
          <button disabled={busy} onClick={onGenerate} className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-60">{busy ? <LoaderCircle size={12} className="animate-spin"/> : <Barcode size={12}/>} Generate</button>
        </div>}
  </div>
}
