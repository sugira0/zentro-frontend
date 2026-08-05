import { useMemo, useRef, useState } from 'react'
import {
  Barcode, Boxes, ChevronDown, ChevronLeft, ChevronRight, Download, Eye,
  Filter, MoreVertical, Package, PackageCheck, PackageX, Pencil, Plus,
  Printer, Search, Upload, X,
} from 'lucide-react'
import { formatMoney } from '../lib/api'
import { ProductBarcodesModal } from '../components/ProductBarcodesModal'
import type { Product } from '../types'

type CatalogProduct = Product & Record<string, any>
type ProductPageProps = {
  products: Product[]
  loading: boolean
  onNewProduct?: () => void
  onRefresh?: () => void
}

const PAGE_SIZE = 10

export function ProductPage({ products, loading, onNewProduct, onRefresh }: ProductPageProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [warehouse, setWarehouse] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [preview, setPreview] = useState<CatalogProduct | null>(null)
  const [barcodesOpen, setBarcodesOpen] = useState(false)
  const importInput = useRef<HTMLInputElement>(null)

  const rows = products as CatalogProduct[]
  const categories = [...new Set(rows.map(item => item.category).filter(Boolean))]
  const warehouses = [...new Set(rows.map(item => item.location || 'Main Warehouse'))]
  const filtered = useMemo(() => rows.filter(item => {
    const text = `${item.name} ${item.sku} ${item.barcode || ''} ${item.category}`.toLowerCase()
    return text.includes(query.toLowerCase())
      && (category === 'all' || item.category === category)
      && (warehouse === 'all' || (item.location || 'Main Warehouse') === warehouse)
      && (status === 'all' || item.stockStatus === status)
  }), [rows, query, category, warehouse, status])
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const allVisibleSelected = visible.length > 0 && visible.every(item => selected.includes(item.id))
  const low = rows.filter(item => item.stockStatus === 'LOW').length
  const out = rows.filter(item => item.stockStatus === 'OUT').length
  const stockValue = rows.reduce((sum, item) => sum + Number(item.cost || item.price || 0) * Number(item.stock || 0), 0)

  const resetPage = () => setPage(1)
  const toggle = (id: string | number) => setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])
  const toggleVisible = () => setSelected(current => allVisibleSelected ? current.filter(id => !visible.some(item => item.id === id)) : [...new Set([...current, ...visible.map(item => item.id)])])

  function exportProducts() {
    const data = selected.length ? filtered.filter(item => selected.includes(item.id)) : filtered
    const csv = [
      ['Product', 'SKU', 'Barcode', 'Category', 'Unit', 'Current Stock', 'Selling Price', 'Warehouse', 'Status'],
      ...data.map(item => [item.name, item.sku, item.barcode || '', item.category, item.unit || 'Piece', item.stock, item.price, item.location || 'Main Warehouse', item.stockStatus]),
    ].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a'); link.href = url; link.download = 'zentro-products.csv'; link.click(); URL.revokeObjectURL(url)
  }

  return <div className="text-slate-950">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold text-slate-500"><span>Inventory</span><span>›</span><span className="text-slate-800">Products</span></div>
        <h1 className="text-[26px] font-extrabold tracking-[-.035em]">Products</h1>
        <p className="mt-1 text-xs font-medium text-slate-500">Manage all your products, track stock, prices and performance.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Action primary icon={Plus} onClick={onNewProduct}>New Product</Action>
        <Action icon={Upload} onClick={() => importInput.current?.click()}>Import</Action>
        <input ref={importInput} type="file" accept=".csv" className="hidden" onChange={() => importInput.current && (importInput.current.value = '')}/>
        <Action icon={Download} onClick={exportProducts}>Export <ChevronDown size={13}/></Action>
        <Action icon={Printer} onClick={() => setBarcodesOpen(true)}>Print Barcodes <ChevronDown size={13}/></Action>
        <Action onClick={() => selected.length && setSelected([])}>Bulk Actions <ChevronDown size={13}/></Action>
      </div>
    </header>

    <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Boxes} label="Total Products" value={rows.length.toLocaleString()} note="Active products" tone="green"/>
      <Metric icon={PackageCheck} label="Low Stock" value={low.toLocaleString()} note="Products" tone="amber"/>
      <Metric icon={PackageX} label="Out of Stock" value={out.toLocaleString()} note="Products" tone="red"/>
      <Metric icon={Package} label="Total Stock Value" value={formatMoney(stockValue)} note="Across all warehouses" tone="blue"/>
    </section>

    <section className="mt-5 flex flex-wrap items-end gap-3">
      <label className="relative min-w-[250px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={event => { setQuery(event.target.value); resetPage() }} placeholder="Search by product name, SKU, barcode..." className="h-11 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs font-semibold outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"/></label>
      <Select label="Category" value={category} onChange={(value: string) => { setCategory(value); resetPage() }} options={categories}/>
      <Select label="Warehouse" value={warehouse} onChange={(value: string) => { setWarehouse(value); resetPage() }} options={warehouses}/>
      <Select label="Status" value={status} onChange={(value: string) => { setStatus(value); resetPage() }} options={['IN_STOCK', 'LOW', 'OUT', 'UNTRACKED']} labels={['In Stock', 'Low Stock', 'Out of Stock', 'Untracked']}/>
      <Action icon={Filter} onClick={() => { setCategory('all'); setWarehouse('all'); setStatus('all'); setQuery(''); resetPage() }}>Filters</Action>
      <button onClick={() => setBarcodesOpen(true)} className="grid h-11 w-11 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 shadow-sm hover:border-emerald-300 hover:text-emerald-700" title="Barcode tools"><Barcode size={17}/></button>
    </section>

    <section className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1180px] text-left text-xs">
          <thead><tr><th className="w-11 px-4"><input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible}/></th><th>Product</th><th>SKU</th><th>Barcode</th><th>Category</th><th>Unit</th><th>Current Stock</th><th>Available Stock</th><th>Selling Price</th><th>Warehouse</th><th>Status</th><th className="px-4 text-right">Actions</th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={12} className="h-60 text-center text-slate-500">Loading live product catalog...</td></tr> : visible.map(item => <ProductRow key={item.id} item={item} checked={selected.includes(item.id)} toggle={() => toggle(item.id)} preview={() => setPreview(item)}/>)}</tbody>
        </table>
        {!loading && visible.length === 0 && <div className="grid min-h-52 place-items-center text-center"><div><Package size={38} className="mx-auto text-slate-300"/><b className="mt-3 block text-sm">No products found</b><p className="mt-1 text-xs text-slate-500">Change your filters or create a new product.</p></div></div>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-[11px] font-medium text-slate-500">
        <span>Showing {visible.length ? (page - 1) * PAGE_SIZE + 1 : 0} to {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length.toLocaleString()} products</span>
        <div className="flex items-center gap-1"><button disabled={page === 1} onClick={() => setPage(value => value - 1)} className="page-button"><ChevronLeft size={14}/></button>{Array.from({ length: Math.min(5, pages) }, (_, index) => index + 1).map(number => <button key={number} onClick={() => setPage(number)} className={`page-button ${page === number ? '!border-emerald-700 !bg-emerald-700 !text-white' : ''}`}>{number}</button>)}{pages > 5 && <span className="px-2">… {pages}</span>}<button disabled={page === pages} onClick={() => setPage(value => value + 1)} className="page-button"><ChevronRight size={14}/></button><span className="ml-2 rounded-md border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700">10 / page</span></div>
      </footer>
    </section>
    {preview && <ProductPreview product={preview} close={() => setPreview(null)}/>}
    {barcodesOpen && <ProductBarcodesModal products={rows} close={() => setBarcodesOpen(false)} refresh={() => onRefresh?.()}/>}
  </div>
}

function ProductRow({ item, checked, toggle, preview }: { item: CatalogProduct; checked: boolean; toggle: () => void; preview: () => void }) {
  const available = Math.max(0, Number(item.stock || 0) - Number(item.reserved || 0))
  return <tr className="border-t border-slate-100 hover:bg-emerald-50/30">
    <td className="px-4"><input type="checkbox" checked={checked} onChange={toggle}/></td>
    <td><button onClick={preview} className="flex items-center gap-3 py-2.5 text-left"><span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-slate-100 bg-slate-50">{item.image ? <img src={item.image} alt="" className="size-full object-cover"/> : <Package size={17} className="text-slate-400"/>}</span><span><b className="block max-w-52 truncate text-[12px] text-slate-950">{item.name}</b><span className="mt-0.5 block text-[10px] text-slate-500">{item.description || 'Business product'}</span></span></button></td>
    <td className="font-mono text-[10px] text-slate-600">{item.sku}</td><td><span className="inline-flex items-center gap-2 font-mono text-[10px] text-slate-600">{item.barcode || '—'}<Barcode size={13}/></span></td>
    <td><span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-bold capitalize text-blue-700">{item.category}</span></td><td className="text-slate-600">{item.unit || 'Piece'}</td>
    <td className="font-mono font-bold text-slate-900">{Number(item.stock || 0).toLocaleString()}</td><td className={`font-mono font-bold ${available === 0 ? 'text-red-600' : item.stockStatus === 'LOW' ? 'text-amber-600' : 'text-emerald-700'}`}>{available.toLocaleString()}</td>
    <td className="font-mono font-bold text-slate-900">{formatMoney(item.price)}</td><td className="text-slate-600">{item.location || 'Main Warehouse'}</td><td><StockStatus status={item.stockStatus}/></td>
    <td className="px-4"><div className="flex justify-end gap-1"><button onClick={preview} className="icon-action" title="View product"><Eye size={13}/></button><button className="icon-action" title="Edit product"><Pencil size={13}/></button><button className="icon-action" title="More actions"><MoreVertical size={13}/></button></div></td>
  </tr>
}

function Metric({ icon: Icon, label, value, note, tone }: any) { const colors: Record<string, string> = { green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-600', blue: 'bg-blue-50 text-blue-700' }; return <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-full ${colors[tone]}`}><Icon size={17}/></span><div><p className="text-[10px] font-bold text-slate-500">{label}</p><b className="mt-1 block font-mono text-base text-slate-950">{value}</b><p className="mt-1 text-[9px] font-semibold text-slate-500">{note}</p></div></div></article> }
function Action({ icon: Icon, children, primary, onClick }: any) { return <button onClick={onClick} className={`flex h-10 items-center gap-2 rounded-md border px-3.5 text-[11px] font-bold shadow-sm transition ${primary ? 'border-emerald-800 bg-emerald-700 text-white hover:bg-emerald-800' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700'}`}>{Icon && <Icon size={14}/>} {children}</button> }
function Select({ label, value, onChange, options, labels }: any) { return <label className="min-w-[180px] rounded-md border border-slate-200 bg-white px-3 py-1.5 shadow-sm"><span className="block text-[8px] font-bold text-slate-500">{label}</span><select value={value} onChange={event => onChange(event.target.value)} className="h-6 w-full border-0 bg-transparent p-0 text-[10px] font-bold text-slate-800 outline-none"><option value="all">All {label === 'Status' ? 'Statuses' : `${label}s`}</option>{options.map((option: string, index: number) => <option key={option} value={option}>{labels?.[index] || option}</option>)}</select></label> }
function StockStatus({ status }: { status: string }) { const style = status === 'OUT' ? 'bg-red-50 text-red-600' : status === 'LOW' ? 'bg-amber-50 text-amber-700' : status === 'UNTRACKED' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'; const label = status === 'OUT' ? 'Out of stock' : status === 'LOW' ? 'Low stock' : status === 'UNTRACKED' ? 'Untracked' : 'Active'; return <span className={`rounded px-2 py-1 text-[9px] font-bold ${style}`}>{label}</span> }
function ProductPreview({ product, close }: { product: CatalogProduct; close: () => void }) { return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 p-4 backdrop-blur-sm" onMouseDown={event => event.target === event.currentTarget && close()}><section className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-[9px] font-extrabold uppercase tracking-[.18em] text-emerald-700">Product preview</p><h2 className="mt-1 text-xl font-extrabold">{product.name}</h2><p className="mt-1 font-mono text-[10px] text-slate-500">{product.sku} · {product.barcode || 'No barcode'}</p></div><button onClick={close} className="icon-action"><X size={15}/></button></div><div className="mt-5 grid gap-4 sm:grid-cols-[130px_1fr]"><div className="grid h-32 place-items-center overflow-hidden rounded-lg bg-slate-50">{product.image ? <img src={product.image} alt="" className="size-full object-cover"/> : <Package size={40} className="text-slate-300"/>}</div><div className="grid grid-cols-2 gap-3">{[['Category', product.category], ['Stock', String(product.stock || 0)], ['Price', formatMoney(product.price)], ['Warehouse', product.location || 'Main Warehouse']].map(([label, value]) => <div key={label} className="rounded-md bg-slate-50 p-3"><p className="text-[9px] font-bold text-slate-500">{label}</p><b className="mt-1 block text-[11px]">{value}</b></div>)}</div></div></section></div> }
