import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { AddDialog } from './components/AddDialog'
import { getJson, sendJson } from './lib/api'
import { Dashboard } from './pages/Dashboard'
import { ProductPage as Products } from './pages/ProductPage'
import { OperationsPage } from './pages/OperationsPage'
import { ProductCreatePage } from './pages/ProductCreatePage'
import type { BusinessAnalytics, Product, SalesData, View } from './types'
import type { AuthUser } from './AuthRoot'

// Partial, not Record<View,...> — types.ts's View union is shared with
// zentro-superadmin and still includes platform-only view ids this app never
// renders, so a full-exhaustiveness record type would demand entries for
// views that don't exist here.
const meta: Partial<Record<View, [string, string]>> = {
  'subscription-upgrade':['Upgrade Subscription','Choose the right Zentro plan for your business'],
  'inventory-overview':['Inventory overview','Monitor stock health, valuation and inventory activity'],warehouses:['Warehouses','Manage storage locations and warehouse capacity'],dashboard: ['Dashboard', 'A live overview of your business'], products: ['Products', 'Manage products, pricing and availability'], categories: ['Categories', 'Organize your product and menu catalog'], movements: ['Stock adjustments', 'Audit inventory corrections and stock activity'], transfers: ['Stock transfers', 'Move inventory between business locations'], 'purchase-orders': ['Purchase orders', 'Plan and receive supplier orders'], suppliers: ['Suppliers', 'Manage your supply network'], sales: ['Point of sale', 'Create sales and collect payments'], 'sales-orders':['Sales orders','Review and manage every customer order'], invoices:['Invoices','Track issued, paid and outstanding invoices'], proforma:['Proforma','Create preliminary quotes for customers before a sale'], returns: ['Returns', 'Process and review product returns'], reports: ['Reports', 'Understand business performance'], alerts: ['Alerts', 'Review stock and operations notifications'], settings: ['Settings', 'Configure your organization and access'], expenses:['Expenses','Track and control business spending'], accounting:['Accounting','Review journals and financial performance'], 'cash-bank':['Cash & Bank','Manage cash accounts and bank activity'], loans:['Loan Dashboard','Monitor the customer credit portfolio'], 'loan-customers':['Customer Loans','Manage customer balances and due dates'], 'loan-payments':['Loan Payments','Review and post customer collections'], 'loan-reports':['Loan Reports','Analyze portfolio risk and collections'], customers:['Customers','Manage customer relationships and balances'], staff:['Staff','Manage employees and workspace access'], 'roles-permissions':['Roles & Permissions','Control what each team member can access'], analytics:['Analytics','Explore business trends and performance'], 'business-setup':['Business Setup','Configure branches, warehouses and business defaults'],
}

const roleHome:Partial<Record<string,View>>={CASHIER:'sales',WAITER:'sales',KITCHEN_STAFF:'sales',DELIVERY_DRIVER:'sales'}
export default function App({user,onUserChange,onLogout}:{user:AuthUser;onUserChange:(user:AuthUser)=>void;onLogout:()=>void}) {
  const [view, setView] = useState<View>(roleHome[user.role]||'dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [sales, setSales] = useState<SalesData | null>(null)
  const [analytics, setAnalytics] = useState<BusinessAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(false), [reload, setReload] = useState(0)
  const [categories, setCategories] = useState<any[]>([]), [suppliers, setSuppliers] = useState<any[]>([]), [inventory, setInventory] = useState<any[]>([])
  useEffect(() => { const permitted=(code:string)=>user.role==='BUSINESS_OWNER'||user.permissions.includes(code),load=<T,>(allowed:boolean,path:string,fallback:T)=>allowed?getJson<T>(path):Promise.resolve(fallback);setLoading(true);Promise.all([load(permitted('products.view'),'/api/products',[] as Product[]),load(permitted('sales.view'),'/api/sales',null as SalesData|null),load(permitted('products.view'),'/api/categories',[] as any[]),load(permitted('procurement.view'),'/api/suppliers',[] as any[]),load(permitted('inventory.view'),'/api/inventory',{items:[]} as any),load(permitted('dashboard.view'),'/api/dashboard/analytics',null as BusinessAnalytics|null)]).then(([p,s,c,sp,inv,a])=>{setProducts(Array.isArray(p)?p:[]);setSales(s);setCategories(Array.isArray(c)?c:[]);setSuppliers(Array.isArray(sp)?sp:[]);setInventory(Array.isArray(inv?.items)?inv.items:[]);setAnalytics(a)}).catch(e=>setError(e instanceof Error?e.message:'Unable to load workspace data')).finally(() => setLoading(false)) }, [reload,user.businessId,user.branchId])
  const [title, subtitle] = meta[view] || ['Zentro', '']
  const addable: View[]=['products','categories','suppliers','movements','transfers','purchase-orders']
  const openAdd=()=>{if(!addable.includes(view))setView('products');setDialog(true)}
  async function switchBusiness(businessId:string){const result=await sendJson<{user:AuthUser}>('/api/auth/switch-business','POST',{businessId});onUserChange(result.user);setView(roleHome[result.user.role]||'dashboard')}
  async function switchBranch(branchId:string){const result=await sendJson<{user:AuthUser}>('/api/auth/switch-branch','POST',{branchId});onUserChange(result.user)}
  useEffect(()=>{const navigate=(event:Event)=>setView((event as CustomEvent<View>).detail);window.addEventListener('zentro:navigate',navigate);return()=>window.removeEventListener('zentro:navigate',navigate)},[])
  return <div className="min-h-screen business-shell"><Sidebar view={view} setView={setView} open={menuOpen} close={() => setMenuOpen(false)} userName={user.name} role={user.role} permissions={user.permissions} enabledModules={user.enabledModules} memberships={user.memberships} businessId={user.businessId} branchId={user.branchId} onBusinessChange={switchBusiness} onBranchChange={switchBranch}/><div className="lg:pl-60"><Header title={title} subtitle={subtitle} openMenu={() => setMenuOpen(true)} onAdd={openAdd} onLogout={onLogout} platform={false} userName={user.name} role={user.role} memberships={user.memberships} businessId={user.businessId} branchId={user.branchId} onBusinessChange={switchBusiness} onBranchChange={switchBranch}/><main className="mx-auto max-w-[1600px] p-4 sm:p-7">{error && <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}. Confirm the API server is reachable.</div>}{view === 'dashboard' ? <Dashboard products={products} sales={sales} analytics={analytics} loading={loading} userName={user.name}/> : view === 'products' ? <Products products={products} loading={loading} onNewProduct={()=>setDialog(true)} onRefresh={()=>setReload(x=>x+1)}/> : <OperationsPage view={view} reload={reload} products={products} businessName={user.businessName||'Business'} businessType={user.businessTypeCode||'general'} onSale={()=>setReload(x=>x+1)} onNewProduct={()=>{setView('products');setDialog(true)}} onData={(kind,data)=>{if(kind==='categories')setCategories(data);if(kind==='suppliers')setSuppliers(data)}}/>}</main></div><button onClick={openAdd} aria-label="Create new" className="fixed bottom-7 right-7 z-20 grid size-14 place-items-center rounded-full bg-gradient-to-br from-[#0aa174] to-[#006a50] text-3xl font-light text-white shadow-[0_16px_35px_rgba(0,105,78,.35)] transition hover:-translate-y-1">+</button>{dialog&&(view==='products'?<ProductCreatePage categories={categories} suppliers={suppliers} close={()=>setDialog(false)} saved={()=>setReload(x=>x+1)}/>:<AddDialog view={addable.includes(view)?view:'products'} categories={categories} suppliers={suppliers} inventory={inventory} close={()=>setDialog(false)} saved={()=>setReload(x=>x+1)}/>)}</div>
}
