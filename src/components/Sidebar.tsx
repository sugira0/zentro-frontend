import { useState } from 'react'
import { AlertTriangle, Boxes, Building2, ChartNoAxesCombined, ChevronDown, ChevronRight, CircleDollarSign, ClipboardList, ContactRound, FileSignature, FolderTree, HandCoins, Landmark, LayoutDashboard, Package, PackageOpen, ReceiptText, RefreshCcw, RotateCcw, Settings, ShoppingBag, Store, Truck, UserCog, UsersRound, WalletCards, X } from 'lucide-react'
import type { View } from '../types'
import type { Membership } from '../AuthRoot'

const links: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'sales', label: 'Sales', icon: Store },
  { id: 'sales-orders', label: 'Sales Orders', icon: ShoppingBag },
  { id: 'invoices', label: 'Invoices', icon: ReceiptText },
  { id: 'proforma', label: 'Proforma', icon: FileSignature },
  { id: 'inventory-overview', label: 'Inventory Overview', icon: Boxes },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'purchase-orders', label: 'Procurement', icon: ShoppingBag },
  { id: 'transfers', label: 'Deliveries', icon: RotateCcw },
  { id: 'movements', label: 'Stock movements', icon: RefreshCcw },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'warehouses', label: 'Warehouses', icon: Building2 },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'returns', label: 'Returns', icon: PackageOpen },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'accounting', label: 'Accounting', icon: ClipboardList },
  { id: 'cash-bank', label: 'Cash & Bank', icon: Landmark },
  { id: 'loans', label: 'Loans', icon: CircleDollarSign },
  { id: 'loan-customers', label: 'Customer Loans', icon: HandCoins },
  { id: 'loan-payments', label: 'Payments', icon: WalletCards },
  { id: 'loan-reports', label: 'Loan Reports', icon: ChartNoAxesCombined },
  { id: 'customers', label: 'Customers', icon: ContactRound },
  { id: 'staff', label: 'Staff', icon: UsersRound },
  { id: 'roles-permissions', label: 'Roles & Permissions', icon: UserCog },
  { id: 'reports', label: 'Reports', icon: ChartNoAxesCombined },
  { id: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'business-setup', label: 'Business Setup', icon: Building2 },
]

export function Sidebar({ view, setView, open, close, userName, role, permissions=[], enabledModules=[], memberships, businessId, branchId, onBusinessChange, onBranchChange }: { view: View; setView: (v: View) => void; open: boolean; close: () => void; userName: string; role: string; permissions?:string[]; enabledModules?:string[]; memberships: Membership[]; businessId:string|null; branchId:string|null; onBusinessChange:(id:string)=>void;onBranchChange:(id:string)=>void }) {
  // Mirrors the granular module.action permission codes in tenant-core.ts / roles.ts —
  // whatever a role is actually granted there is what decides nav visibility here, so
  // there's no separate hardcoded per-role-code list to fall out of sync with it.
  const permissionFor:Partial<Record<View,string>>={products:'products.view',categories:'products.view','inventory-overview':'inventory.view',movements:'inventory.view',transfers:'inventory.view',warehouses:'inventory.view','purchase-orders':'procurement.view',suppliers:'procurement.view',sales:'sales.view','sales-orders':'sales.view',invoices:'sales.view',proforma:'sales.view',returns:'sales.view',customers:'customers.view',expenses:'expenses.view',accounting:'accounting.view','cash-bank':'cash_bank.view',loans:'loans.view','loan-customers':'loans.view','loan-payments':'loans.view','loan-reports':'loans.view',reports:'reports.view',analytics:'reports.view',staff:'staff.view','roles-permissions':'staff.edit',settings:'settings.view','business-setup':'settings.view'}
  // Mirrors the backend's hasRequiredModule() gate (tenant-core.ts) so the nav
  // never links to a module the business hasn't been assigned — otherwise
  // privileged roles see every link regardless of subscription and land on a
  // dead-end "module not enabled" page after the API 403s.
  const moduleFor:Partial<Record<View,string[]>>={products:['catalog'],categories:['catalog'],'inventory-overview':['inventory'],movements:['inventory'],transfers:['inventory'],warehouses:['inventory'],suppliers:['suppliers'],'purchase-orders':['suppliers'],expenses:['expenses'],accounting:['expenses'],loans:['loans'],'loan-customers':['loans'],'loan-payments':['loans'],'loan-reports':['loans'],sales:['retail_pos','restaurant','wholesale'],'sales-orders':['retail_pos','restaurant','wholesale'],invoices:['retail_pos','restaurant','wholesale'],returns:['retail_pos','restaurant','wholesale']}
  // Business Owner's access can never be reduced (see roles.ts); every other role,
  // including Admin and Manager, only sees what its assigned permissions allow.
  const privileged=role==='BUSINESS_OWNER',has=(code?:string)=>!code||permissions.includes(code)
  const allowedByPermission=(id:View)=>id==='alerts'||id==='dashboard'||has(permissionFor[id])
  const moduleAllowed=(id:View)=>{const required=moduleFor[id];return !required||required.some(m=>enabledModules.includes(m))}
  const visibleLinks=links.filter(x=>(privileged||allowedByPermission(x.id))&&moduleAllowed(x.id))
  return <>
    {open && <button aria-label="Close navigation" onClick={close} className="fixed inset-0 z-30 bg-black/55 lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line/60 bg-gradient-to-b from-[#003b38] via-[#002d31] to-[#001c2d] px-3.5 py-4 shadow-[18px_0_60px_rgba(0,0,0,.2)] transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-4 flex items-center gap-2 px-1 py-1">
        <div className="zentro-brand-lockup h-[68px] min-w-0 flex-1" role="img" aria-label="Zentro Business Management" />
        <button onClick={close} className="ml-auto rounded-xl p-2 text-muted hover:bg-white/5 lg:hidden"><X size={19}/></button>
      </div>
      <nav className="zentro-nav min-h-0 flex-1 overflow-y-auto pr-1" aria-label="Operations modules">
        <BusinessNavigation links={visibleLinks} view={view} select={id=>{setView(id);close()}}/>
      </nav>
      <div className="mt-3 rounded-xl border border-[#276451] bg-black/10 p-3"><p className="text-xs font-bold">Upgrade Plan</p><p className="mt-1 text-[10px] text-muted">Unlock more features</p><button onClick={()=>{setView('subscription-upgrade');close()}} className="mt-3 flex w-full items-center justify-between text-[10px] font-bold text-brand">View plans <ChevronRight size={13}/></button></div>
    </aside>
  </>
}

function BusinessNavigation({links,view,select}:{links:{id:View;label:string;icon:typeof LayoutDashboard}[];view:View;select:(id:View)=>void}){
 const salesIds:View[]=['sales','sales-orders','invoices','proforma','returns'],inventoryIds:View[]=['inventory-overview','products','movements','transfers','purchase-orders','suppliers','warehouses','categories'],loanIds:View[]=['loans','loan-customers','loan-payments','loan-reports']
 const[salesOpen,setSalesOpen]=useState(salesIds.includes(view)),[inventoryOpen,setInventoryOpen]=useState(inventoryIds.includes(view)),[loansOpen,setLoansOpen]=useState(loanIds.includes(view))
 const groups=[['', ['dashboard']],['Finance',['expenses','accounting','cash-bank']],['Customers',['customers']],['People',['staff','roles-permissions']],['Reports',['reports','analytics']],['Settings',['settings','business-setup']]] as const
 const salesLinks=links.filter(x=>salesIds.includes(x.id)),inventoryLinks=links.filter(x=>inventoryIds.includes(x.id)),loanLinks=links.filter(x=>loanIds.includes(x.id))
 const childLabel=(id:View,label:string)=>id==='sales'?'POS':id==='inventory-overview'?'Overview':id==='movements'?'Stock Adjustments':id==='transfers'?'Stock Transfers':id==='loans'?'Dashboard':label
 const dropdown=(title:string,icon:typeof LayoutDashboard,items:typeof links,open:boolean,toggle:()=>void,activeIds:View[])=>{const Icon=icon;return <div className="mb-1"><button onClick={toggle} className={`focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-[9px] text-[12.5px] transition ${activeIds.includes(view)?'bg-gradient-to-r from-[#087557] to-[#0a8b67] text-white shadow-sm':'text-[#c0d3cc] hover:bg-white/5 hover:text-white'}`}><Icon size={16}/><span className="font-semibold">{title}</span>{open?<ChevronDown className="ml-auto" size={14}/>:<ChevronRight className="ml-auto" size={14}/>}</button>{open&&<div className="relative ml-5 mt-1 space-y-0.5 border-l border-emerald-500/35 pb-1 pl-3">{items.map(({id,label})=><button key={id} onClick={()=>select(id)} className={`relative flex min-h-8 w-full items-center rounded-md px-2 py-1.5 text-left text-[11.5px] transition before:absolute before:-left-3 before:top-1/2 before:w-2 before:border-t before:border-emerald-500/35 ${view===id?'bg-emerald-400/10 font-bold text-[#43e4aa]':'text-[#b8cec6] hover:bg-white/5 hover:text-white'}`}>{childLabel(id,label)}</button>)}</div>}</div>}
 const button=({id,label,icon:Icon}:{id:View;label:string;icon:typeof LayoutDashboard})=><button key={id} onClick={()=>select(id)} className={`focus-ring group relative flex w-full items-center gap-3 rounded-lg px-3 py-[9px] text-[12.5px] transition ${view===id?'bg-gradient-to-r from-[#087557] to-[#0a8b67] text-white shadow-sm':'text-[#c0d3cc] hover:bg-white/5 hover:text-white'}`}><Icon size={16}/><span className="font-medium">{label}</span>{view===id&&<ChevronRight className="ml-auto" size={13}/>}</button>
 return <>{groups.map(([label,ids],index)=>{const items=links.filter(x=>(ids as readonly string[]).includes(x.id));if(!items.length&&index!==1)return null;return <div className="mb-4 last:mb-2" key={label||'overview'}>{label&&<p className="mb-1.5 px-3 text-[9px] font-bold uppercase tracking-[.16em] text-[#7fa99a]">{label}</p>}{index===1&&<>{salesLinks.length>0&&dropdown('Sales',Store,salesLinks,salesOpen,()=>setSalesOpen(x=>!x),salesIds)}{inventoryLinks.length>0&&dropdown('Inventory',Boxes,inventoryLinks,inventoryOpen,()=>setInventoryOpen(x=>!x),inventoryIds)}{loanLinks.length>0&&dropdown('Loans',CircleDollarSign,loanLinks,loansOpen,()=>setLoansOpen(x=>!x),loanIds)}</>}{items.map(button)}</div>})}</>
}
