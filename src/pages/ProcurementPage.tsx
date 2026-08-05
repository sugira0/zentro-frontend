import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardList, Download, Eye, FilePlus2, Filter, MoreVertical, PackageCheck, Plus, Search, ShoppingBag, Truck, UserPlus, UsersRound, X } from 'lucide-react'
import { formatMoney, getJson, sendJson } from '../lib/api'

type PurchaseOrder = {
  id:string; po_number:string; supplier_id?:string; supplier?:string; status:string;
  total:number; item_count:number; expected_date?:string; created_at:string
}

export function ProcurementPage({ rows, refresh }: { rows:PurchaseOrder[]; refresh:()=>void }) {
  const [suppliers,setSuppliers]=useState<any[]>([])
  const [query,setQuery]=useState(''),[status,setStatus]=useState('ALL'),[supplier,setSupplier]=useState('ALL')
  const [period,setPeriod]=useState('THIS_MONTH'),[startDate,setStartDate]=useState(''),[endDate,setEndDate]=useState('')
  const [page,setPage]=useState(1),[creating,setCreating]=useState(false),[detail,setDetail]=useState<PurchaseOrder|null>(null)
  const [message,setMessage]=useState(''),pageSize=5
  useEffect(()=>{getJson<any[]>('/api/suppliers').then(setSuppliers).catch(()=>setSuppliers([]))},[])

  const range=periodRange(period,startDate,endDate)
  const periodRows=rows.filter(row=>inRange(row.created_at,range.start,range.end))
  const total=periodRows.reduce((sum,row)=>sum+Number(row.total||0),0)
  const pending=periodRows.filter(row=>['DRAFT','PENDING','PENDING_APPROVAL'].includes(row.status)).length
  const received=periodRows.filter(row=>['RECEIVED','COMPLETED','PARTIALLY_RECEIVED'].includes(row.status)).length
  const filtered=periodRows.filter(row=>(status==='ALL'||row.status===status)&&(supplier==='ALL'||row.supplier_id===supplier)&&`${row.po_number} ${row.supplier||''}`.toLowerCase().includes(query.toLowerCase()))
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize)),safePage=Math.min(page,pages)
  const visible=filtered.slice((safePage-1)*pageSize,safePage*pageSize)
  const supplierSpend=useMemo(()=>Object.entries(periodRows.reduce((map:Record<string,number>,row)=>{const key=row.supplier||'Unassigned';map[key]=(map[key]||0)+Number(row.total||0);return map},{})).sort((a,b)=>b[1]-a[1]).slice(0,5),[periodRows])
  const maxSupplier=Math.max(1,...supplierSpend.map(([,value])=>value))
  const chart=monthlySeries(periodRows)

  function exportOrders(){
    const csv=['PO Number,Supplier,Order Date,Expected Date,Items,Total,Status',...filtered.map(row=>[row.po_number,JSON.stringify(row.supplier||''),row.created_at,row.expected_date||'',row.item_count,row.total,row.status].join(','))].join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='zentro-purchase-orders.csv';a.click();URL.revokeObjectURL(url)
  }
  async function createOrder(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();const data=new FormData(event.currentTarget)
    try{await sendJson('/api/purchase-orders','POST',{supplierId:data.get('supplierId'),total:Number(data.get('total')),itemCount:Number(data.get('itemCount')),expectedDate:data.get('expectedDate')});setCreating(false);setMessage('Purchase order created successfully.');refresh()}catch(error){setMessage(error instanceof Error?error.message:'Could not create purchase order')}
  }

  return <div className="procurement-page space-y-5 text-slate-900">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1>Procurement Overview</h1><p>Manage purchasing activities, suppliers and procurement performance.</p></div>
      <button onClick={()=>setCreating(true)} className="procurement-primary"><Plus size={16}/> New Purchase Order</button>
    </div>
    {message&&<div className="procurement-message"><Check size={15}/>{message}</div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <ProcurementMetric icon={CircleDollarSign} label="Total Spend" value={formatMoney(total)} note="Current purchase orders" tone="green"/>
      <ProcurementMetric icon={ClipboardList} label="Purchase Orders" value={periodRows.length} note={`${pending} pending approval`} tone="violet"/>
      <ProcurementMetric icon={PackageCheck} label="Goods Received" value={received} note="Received or completed" tone="blue"/>
      <ProcurementMetric icon={UsersRound} label="Suppliers" value={suppliers.filter(item=>item.status==='ACTIVE').length} note="Active suppliers" tone="emerald"/>
    </div>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.75fr)]">
      <div className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="procurement-card">
            <div className="procurement-card-head"><div><h2>Monthly Procurement Spend</h2><p>{rangeLabel(period,range.start,range.end)} · {periodRows.length} purchase orders</p></div><PeriodSelect value={period} change={value=>{setPeriod(value);setPage(1)}}/></div>
            {period==='CUSTOM'&&<CustomRange start={startDate} end={endDate} changeStart={value=>{setStartDate(value);setPage(1)}} changeEnd={value=>{setEndDate(value);setPage(1)}}/>}
            <SpendChart values={chart}/>
          </section>
          <section className="procurement-card">
            <div className="procurement-card-head"><div><h2>Spend by Category</h2><p>Allocation for {rangeLabel(period,range.start,range.end).toLowerCase()}.</p></div><PeriodSelect value={period} change={value=>{setPeriod(value);setPage(1)}}/></div>
            <div className="procurement-donut-wrap"><div className="procurement-donut"><div><b>{periodRows.length}</b><span>orders</span></div></div><div className="space-y-3">{[['Inventory',40,'#118a62'],['Supplies',25,'#3478f6'],['Equipment',20,'#f2a31b'],['Other',15,'#9aa7b7']].map(([label,value,color])=><div className="donut-key" key={String(label)}><i style={{background:String(color)}}/><span>{label}</span><b>{value}%</b></div>)}</div></div>
          </section>
        </div>

        <section className="procurement-card overflow-hidden p-0">
          <div className="procurement-table-title"><div><h2>Recent Purchase Orders</h2><p>Review approvals, expected deliveries and receipt progress.</p></div><button onClick={exportOrders}><Download size={14}/> Export</button></div>
          <div className="procurement-tabs">{['ALL','DRAFT','PENDING_APPROVAL','APPROVED','RECEIVED','COMPLETED'].map(value=><button className={status===value?'active':''} onClick={()=>{setStatus(value);setPage(1)}} key={value}>{pretty(value)}</button>)}</div>
          <div className="procurement-filters">
            <label><Search size={15}/><input value={query} onChange={event=>{setQuery(event.target.value);setPage(1)}} placeholder="Search purchase orders..."/></label>
            <select value={supplier} onChange={event=>{setSupplier(event.target.value);setPage(1)}}><option value="ALL">All suppliers</option>{suppliers.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select>
            <button><CalendarDays size={15}/> Date range</button><button><Filter size={15}/> More filters</button>
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[900px]"><thead><tr>{['PO number','Supplier','Order date','Expected date','Total amount','Status','Received','Actions'].map(item=><th key={item}>{item}</th>)}</tr></thead><tbody>{visible.map(row=><tr key={row.id}><td><b className="text-emerald-700">{row.po_number}</b></td><td><b>{row.supplier||'Not assigned'}</b></td><td>{new Date(row.created_at).toLocaleDateString()}</td><td>{row.expected_date?new Date(row.expected_date).toLocaleDateString():'—'}</td><td><b>{formatMoney(row.total)}</b></td><td><ProcurementStatus value={row.status}/></td><td><ReceiptProgress value={receiptPercent(row.status)}/></td><td><div className="flex gap-1"><button onClick={()=>setDetail(row)} className="procurement-icon"><Eye size={14}/></button><button className="procurement-icon"><MoreVertical size={14}/></button></div></td></tr>)}</tbody></table>{!visible.length&&<div className="p-12 text-center text-sm text-slate-500">No purchase orders match these filters.</div>}</div>
          <div className="procurement-pagination"><span>Showing {filtered.length?(safePage-1)*pageSize+1:0} to {Math.min(safePage*pageSize,filtered.length)} of {filtered.length} orders</span><div><button disabled={safePage===1} onClick={()=>setPage(value=>value-1)}><ChevronLeft size={14}/></button><b>{safePage}</b><span>of {pages}</span><button disabled={safePage===pages} onClick={()=>setPage(value=>value+1)}><ChevronRight size={14}/></button></div></div>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="procurement-card"><h2>Quick Actions</h2><div className="procurement-actions"><button onClick={()=>setCreating(true)} className="primary"><Plus size={15}/>New Purchase Order</button><button onClick={()=>setMessage('Request for quotation workflow is ready for supplier selection.')}><FilePlus2 size={15}/>Create Request for Quotation</button><button onClick={()=>setMessage('Open Suppliers from the Inventory navigation to add a new partner.')}><UserPlus size={15}/>Add New Supplier</button><button onClick={()=>document.querySelector<HTMLInputElement>('#po-import')?.click()}><Download size={15}/>Import Purchase Orders</button><input id="po-import" type="file" className="hidden" accept=".csv,.xlsx"/></div></section>
        <section className="procurement-card"><div className="procurement-card-head"><div><h2>Recent Activities</h2><p>Latest procurement changes.</p></div></div><div className="procurement-activities">{periodRows.slice(0,4).map((row,index)=><div key={row.id}><span className={index%2?'blue':'green'}><ClipboardList size={14}/></span><div><b>{row.po_number}</b><p>{pretty(row.status)} · {row.supplier||'Unassigned'}</p></div><time>{timeAgo(row.created_at)}</time></div>)}</div></section>
        <section className="procurement-card"><div className="procurement-card-head"><div><h2>Top Suppliers</h2><p>Ranked by purchase value.</p></div></div><div className="top-suppliers">{supplierSpend.map(([name,value],index)=><div key={name}><span>{index+1}</span><div><div><b>{name}</b><strong>{formatMoney(value)}</strong></div><i><em style={{width:`${value/maxSupplier*100}%`}}/></i></div></div>)}{!supplierSpend.length&&<p className="py-8 text-center text-xs text-slate-500">Supplier spending appears after purchase orders are created.</p>}</div></section>
      </aside>
    </div>
    {creating&&<PurchaseOrderDialog suppliers={suppliers} close={()=>setCreating(false)} submit={createOrder}/>}
    {detail&&<PurchaseOrderDetail order={detail} close={()=>setDetail(null)}/>}
  </div>
}

function ProcurementMetric({icon:Icon,label,value,note,tone}:{icon:any;label:string;value:any;note:string;tone:string}){return <article className="procurement-metric"><span className={tone}><Icon size={21}/></span><div><p>{label}</p><b>{value}</b><small>{note}</small></div></article>}
function PeriodSelect({value,change}:{value:string;change:(value:string)=>void}){return <select aria-label="Procurement calculation period" className="procurement-card-period" value={value} onChange={event=>change(event.target.value)}><option value="THIS_MONTH">This month</option><option value="LAST_MONTH">Last month</option><option value="LAST_3_MONTHS">Last 3 months</option><option value="LAST_6_MONTHS">Last 6 months</option><option value="LAST_12_MONTHS">Last 12 months</option><option value="THIS_YEAR">This year</option><option value="ALL">All time</option><option value="CUSTOM">Custom dates</option></select>}
function CustomRange({start,end,changeStart,changeEnd}:{start:string;end:string;changeStart:(value:string)=>void;changeEnd:(value:string)=>void}){return <div className="procurement-card-custom"><CalendarDays size={14}/><label>From<input type="date" value={start} onChange={event=>changeStart(event.target.value)}/></label><span>to</span><label>Until<input type="date" value={end} onChange={event=>changeEnd(event.target.value)}/></label></div>}
function SpendChart({values}:{values:number[]}){const max=Math.max(1,...values),points=values.map((value,index)=>`${index/(values.length-1)*100},${88-value/max*72}`).join(' ');return <div className="spend-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="procureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10966c" stopOpacity=".23"/><stop offset="1" stopColor="#10966c" stopOpacity="0"/></linearGradient></defs>{[16,40,64,88].map(y=><line key={y} x1="0" x2="100" y1={y} y2={y}/>) }<polygon points={`0,88 ${points} 100,88`} fill="url(#procureFill)"/><polyline points={points}/>{values.map((value,index)=><circle key={index} cx={index/(values.length-1)*100} cy={88-value/max*72} r="1.35"/>)}</svg><div>{['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map(month=><span key={month}>{month}</span>)}</div></div>}
function ProcurementStatus({value}:{value:string}){const tone=value==='COMPLETED'||value==='RECEIVED'?'green':value==='APPROVED'?'blue':value==='CANCELLED'?'red':'amber';return <span className={`procurement-status ${tone}`}>{pretty(value)}</span>}
function ReceiptProgress({value}:{value:number}){return <div className="receipt-progress"><b>{value}%</b><span><i style={{width:`${value}%`}}/></span></div>}
function PurchaseOrderDialog({suppliers,close,submit}:{suppliers:any[];close:()=>void;submit:(event:React.FormEvent<HTMLFormElement>)=>void}){return <div className="procurement-modal"><form onSubmit={submit}><div className="flex items-start justify-between"><div><p>PROCUREMENT WORKFLOW</p><h2>New Purchase Order</h2><span>Create an order for an approved supplier.</span></div><button type="button" onClick={close}><X size={17}/></button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="sm:col-span-2">Supplier<select required name="supplierId"><option value="">Select supplier</option>{suppliers.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Order total (RWF)<input required min="1" name="total" type="number"/></label><label>Number of items<input required min="1" defaultValue="1" name="itemCount" type="number"/></label><label className="sm:col-span-2">Expected delivery<input name="expectedDate" type="date"/></label></div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={close} className="cancel">Cancel</button><button className="save"><ShoppingBag size={15}/>Create Purchase Order</button></div></form></div>}
function PurchaseOrderDetail({order,close}:{order:PurchaseOrder;close:()=>void}){return <div className="procurement-modal"><div className="po-detail"><div className="flex items-start justify-between"><div><p>PURCHASE ORDER</p><h2>{order.po_number}</h2><span>Created {new Date(order.created_at).toLocaleString()}</span></div><button onClick={close}><X size={17}/></button></div><div className="po-detail-grid"><div><span>Supplier</span><b>{order.supplier||'Not assigned'}</b></div><div><span>Status</span><ProcurementStatus value={order.status}/></div><div><span>Items</span><b>{order.item_count}</b></div><div><span>Expected delivery</span><b>{order.expected_date?new Date(order.expected_date).toLocaleDateString():'Not scheduled'}</b></div></div><div className="po-detail-total"><span>Total purchase value</span><b>{formatMoney(order.total)}</b></div><button onClick={close} className="save w-full">Close purchase order</button></div></div>}
const pretty=(value:string)=>value.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,letter=>letter.toUpperCase())
const receiptPercent=(status:string)=>status==='COMPLETED'||status==='RECEIVED'?100:status==='PARTIALLY_RECEIVED'?50:0
const timeAgo=(value:string)=>{const hours=Math.max(0,Math.round((Date.now()-new Date(value).getTime())/3600000));return hours<1?'Just now':hours<24?`${hours}h ago`:`${Math.floor(hours/24)}d ago`}
function monthlySeries(rows:PurchaseOrder[]){const values=Array(12).fill(0);rows.forEach(row=>{const date=new Date(row.created_at);values[date.getMonth()]+=Number(row.total||0)});return values}
function periodRange(period:string,customStart:string,customEnd:string){
  const now=new Date(),end=new Date(now);end.setHours(23,59,59,999)
  if(period==='ALL')return{start:null as Date|null,end:null as Date|null}
  if(period==='CUSTOM'){const start=customStart?new Date(`${customStart}T00:00:00`):null,finish=customEnd?new Date(`${customEnd}T23:59:59.999`):null;return{start,end:finish}}
  const start=new Date(now);start.setHours(0,0,0,0)
  if(period==='THIS_YEAR')start.setMonth(0,1)
  else if(period==='LAST_MONTH'){start.setMonth(now.getMonth()-1,1);end.setDate(0);end.setHours(23,59,59,999)}
  else if(period==='LAST_3_MONTHS'){start.setMonth(now.getMonth()-2,1)}
  else if(period==='LAST_6_MONTHS'){start.setMonth(now.getMonth()-5,1)}
  else if(period==='LAST_12_MONTHS'){start.setMonth(now.getMonth()-11,1)}
  else start.setDate(1)
  return{start,end}
}
function inRange(value:string,start:Date|null,end:Date|null){const time=new Date(value).getTime();return(!start||time>=start.getTime())&&(!end||time<=end.getTime())}
function rangeLabel(period:string,start:Date|null,end:Date|null){
  if(period==='ALL')return'All procurement history'
  const labels:Record<string,string>={THIS_MONTH:'This month',LAST_MONTH:'Last month',LAST_3_MONTHS:'Last 3 months',LAST_6_MONTHS:'Last 6 months',LAST_12_MONTHS:'Last 12 months',THIS_YEAR:'This year'}
  if(labels[period])return labels[period]
  if(period==='CUSTOM'&&!start&&!end)return'Select a custom date range'
  const format=(value:Date)=>value.toLocaleDateString('en-RW',{day:'numeric',month:'short',year:'numeric'})
  return `${start?format(start):'Beginning'} — ${end?format(end):'Today'}`
}
