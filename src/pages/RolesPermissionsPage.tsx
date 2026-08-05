import { useMemo, useState } from 'react'
import { BarChart3, BookOpen, Boxes, BriefcaseBusiness, Building2, Check, ChefHat, CircleDollarSign, CircleMinus, ContactRound, Crown, Eye, FileChartColumn, HandCoins, Landmark, LayoutDashboard, LockKeyhole, PackageCheck, Plus, ReceiptText, Save, Settings2, ShieldCheck, ShoppingBag, ShoppingCart, Store, Trash2, Truck, UserCog, UsersRound, UtensilsCrossed, WalletCards, Warehouse, X } from 'lucide-react'
import { sendJson } from '../lib/api'
import { ViewportPortal } from '../components/ViewportPortal'
import { ConfirmDialog } from '../components/ConfirmDialog'

type Permission={action:string;code:string;name:string}
type Module={code:string;name:string;actions:Permission[]}
type Role={id:string;code:string;name:string;is_system:number;user_count:number;permissions:string[]}
type Data={roles:Role[];modules:Module[];actions:string[]}
const icons:any={
 BUSINESS_OWNER:Crown,BUSINESS_ADMIN:ShieldCheck,ADMINISTRATOR:Crown,
 MANAGER:BriefcaseBusiness,BRANCH_MANAGER:Store,ACCOUNTANT:CircleDollarSign,
 SALESPERSON:BarChart3,SALES_EXECUTIVE:BarChart3,INVENTORY_OFFICER:Boxes,
 STORE_KEEPER:PackageCheck,WAITER:UtensilsCrossed,WAITSTAFF:UtensilsCrossed,
 CASHIER:WalletCards,PROCUREMENT_OFFICER:ShoppingBag,WAREHOUSE_OFFICER:Warehouse,
 DELIVERY_DRIVER:Truck,KITCHEN_STAFF:ChefHat,VIEWER:Eye,FINANCE_OFFICER:HandCoins
}

export function RolesPermissionsPage({data,refresh}:{data:Data;refresh:()=>void}){
 const roles=Array.isArray(data?.roles)?data.roles:[],modules=Array.isArray(data?.modules)?data.modules:[],actions=Array.isArray(data?.actions)?data.actions:['view','create','edit','delete','approve','export']
 const[selectedId,setSelectedId]=useState(roles[0]?.id||''),[draft,setDraft]=useState<string[]|null>(null),[tab,setTab]=useState<'roles'|'overview'>('roles'),[creating,setCreating]=useState(false),[guide,setGuide]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[confirmDelete,setConfirmDelete]=useState(false)
 const selected=roles.find(x=>x.id===selectedId)||roles[0],permissions=draft||selected?.permissions||[],dirty=Boolean(draft)
 function choose(role:Role){setSelectedId(role.id);setDraft(null);setMessage('')}
 function toggle(code:string){if(!selected||selected.code==='BUSINESS_OWNER')return;setDraft(current=>{const source=current||selected.permissions;return source.includes(code)?source.filter(x=>x!==code):[...source,code]})}
 async function save(){if(!selected||!draft)return;setBusy(true);try{await sendJson(`/api/roles/${selected.id}`,'PATCH',{permissions:draft});setMessage(`Permissions for ${selected.name} were updated.`);setDraft(null);refresh()}catch(e){setMessage(e instanceof Error?e.message:'Could not update permissions')}finally{setBusy(false)}}
 async function remove(){if(!selected)return;await sendJson(`/api/roles/${selected.id}`,'DELETE');setMessage('Role deleted.');setSelectedId('');refresh()}
 const totalAssignments=roles.reduce((n,x)=>n+Number(x.user_count||0),0)
 return <div className="rbac-page">
  <header className="rbac-title"><div><h1>Roles & Permissions</h1><small>Manage user roles and what they can access in Zentro.</small></div><div><button onClick={()=>setCreating(true)}><Plus size={16}/>Add role</button><button className="primary" onClick={()=>setGuide(true)}><BookOpen size={16}/>Permission guide</button></div></header>
  {message&&<div className={`rbac-message ${/updated|deleted/i.test(message)?'success':'error'}`}><span>{message}</span><button onClick={()=>setMessage('')}><X size={14}/></button></div>}
  <nav className="rbac-tabs"><button className={tab==='roles'?'active':''} onClick={()=>setTab('roles')}>Roles</button><button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}>Permissions overview</button></nav>
  {tab==='roles'?<div className="rbac-layout">
   <aside className="rbac-role-panel"><div className="rbac-panel-head"><div><h2>Roles</h2></div><button onClick={()=>setCreating(true)}><Plus size={14}/>Add role</button></div><div className="rbac-role-list">{roles.map(role=><RoleButton key={role.id} role={role} active={role.id===selected?.id} onClick={()=>choose(role)}/>)}</div><footer>Showing 1 to {roles.length} of {roles.length} roles</footer></aside>
   {selected?<main className="rbac-matrix-card"><div className="rbac-selected"><RoleIcon role={selected}/><div><div><h2>{selected.name}</h2>{selected.is_system?<span>System role</span>:<span className="custom">Custom role</span>}</div><p>{selected.code==='BUSINESS_OWNER'?'Protected role with complete business access.':`${selected.user_count} user${selected.user_count===1?'':'s'} currently assigned to this role.`}</p></div><div className="rbac-selected-actions">{!selected.is_system&&<button className="danger" onClick={()=>setConfirmDelete(true)}><Trash2 size={14}/>Delete</button>}<button disabled={!dirty||busy} className="save" onClick={save}><Save size={15}/>{busy?'Saving…':'Save changes'}</button></div></div>
    <div className="rbac-access-head"><div><h3>Module Access</h3><p>Choose what this role can access.</p></div><div><span className="full"><Check/>Full Access</span><span className="partial"><CircleMinus/>Partial Access</span><span className="none"><X/>No Access</span></div></div>
    <div className="rbac-table-wrap"><table><thead><tr><th>Module</th>{actions.map(x=><th key={x}>{title(x)}</th>)}</tr></thead><tbody>{modules.map(module=>{const moduleCodes=(module.actions||[]).map(x=>x.code),hasModuleAccess=moduleCodes.some(code=>permissions.includes(code));return <tr key={module.code}><td><ModuleIcon code={module.code}/><b>{module.name}</b></td>{(module.actions||[]).map(permission=>{const active=permissions.includes(permission.code),state=active?'allowed':hasModuleAccess?'partial':'denied';return <td key={permission.code}><button disabled={selected.code==='BUSINESS_OWNER'} aria-label={`${active?'Remove':'Grant'} ${permission.name}`} title={`${permission.name} · ${active?'Allowed':hasModuleAccess?'Not granted (partial module access)':'No module access'}`} className={state} onClick={()=>toggle(permission.code)}>{active?<Check size={14}/>:hasModuleAccess?<CircleMinus size={14}/>:<X size={13}/>}</button></td>})}</tr>})}</tbody></table></div>
    <div className="rbac-impact"><LockKeyhole size={17}/><div><b>Changes apply to every user assigned to this role.</b><p>Active sessions receive the new permissions when their session context refreshes.</p></div>{dirty&&<button onClick={()=>setDraft(null)}>Discard changes</button>}</div>
   </main>:<div className="rbac-empty">No roles are configured for this business.</div>}
  </div>:<Overview data={{roles,modules,actions}}/>}
  {creating&&<RoleDialog modules={modules} close={()=>setCreating(false)} done={()=>{setCreating(false);refresh()}}/>}
  {guide&&<Guide close={()=>setGuide(false)}/>}
  {confirmDelete&&selected&&<ConfirmDialog title="Delete this role?" message={`"${selected.name}" will be permanently deleted. This cannot be undone.`} confirmLabel="Delete role" onConfirm={remove} close={()=>setConfirmDelete(false)}/>}
 </div>
}
function RoleButton({role,active,onClick}:{role:Role;active:boolean;onClick:()=>void}){return <button className={active?'active':''} onClick={onClick}><RoleIcon role={role}/><div><span><b>{role.name}</b>{role.is_system?<em>System Role</em>:null}</span><p>{roleDescription(role.code)}</p></div><strong>{role.user_count}<small>{role.user_count===1?'user':'users'}</small></strong><span className="chevron">›</span></button>}
function RoleIcon({role}:{role:Role}){const Icon=icons[role.code]||UsersRound;return <span className={`rbac-role-icon role-${role.code.toLowerCase().replaceAll('_','-')}`}><Icon size={22} strokeWidth={2}/></span>}
function ModuleIcon({code}:{code:string}){
 const moduleIcons:Record<string,any>={
  dashboard:LayoutDashboard,
  sales:ShoppingCart,
  customers:ContactRound,
  products:PackageCheck,
  inventory:Boxes,
  procurement:Truck,
  expenses:ReceiptText,
  accounting:WalletCards,
  cash_bank:Landmark,
  loans:HandCoins,
  staff:UsersRound,
  reports:FileChartColumn,
  settings:Settings2
 }
 const Icon=moduleIcons[code]||Building2
 return <span className={`rbac-module-icon module-${code.replaceAll('_','-')}`}><Icon size={17} strokeWidth={2}/></span>
}
function Overview({data}:{data:Data}){return <div className="rbac-overview"><header><div><h2>Permission coverage</h2><p>Compare access levels across all business roles.</p></div><div><b>{data.modules.length*data.actions.length}</b><span>available permissions</span></div></header><div className="rbac-overview-grid">{data.roles.map(role=>{const percent=Math.round(role.permissions.length/(data.modules.length*data.actions.length)*100);return <article key={role.id}><RoleIcon role={role}/><div><h3>{role.name}</h3><p>{role.user_count} assigned users</p><div><i style={{width:`${percent}%`}}/></div><small>{percent}% permission coverage</small></div></article>})}</div></div>}
function RoleDialog({modules,close,done}:{modules:Module[];close:()=>void;done:()=>void}){const[busy,setBusy]=useState(false),[error,setError]=useState(''),[name,setName]=useState(''),defaults=useMemo(()=>modules.flatMap(x=>{const view=(x.actions||[]).find(a=>a.action==='view');return view?[view.code]:[]}),[modules]);async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);try{await sendJson('/api/roles','POST',{name,permissions:defaults});done()}catch(e){setError(e instanceof Error?e.message:'Could not create role')}finally{setBusy(false)}}return <ViewportPortal><div className="rbac-modal" role="dialog" aria-modal="true"><form onSubmit={submit}><header><div><p>ACCESS CONTROL</p><h2>Create business role</h2><span>Start with safe view access, then customize the role matrix.</span></div><button type="button" onClick={close}><X size={17}/></button></header><div className="rbac-form"><label>Role name *<input autoFocus required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Branch Supervisor"/></label><div className="rbac-role-preview"><ShieldCheck size={20}/><div><b>{name||'New business role'}</b><p>View access to {modules.length} modules will be granted initially.</p></div></div>{error&&<p className="rbac-form-error">{error}</p>}</div><footer><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}><Plus size={15}/>{busy?'Creating…':'Create role'}</button></footer></form></div></ViewportPortal>}
function Guide({close}:{close:()=>void}){return <ViewportPortal><div className="rbac-modal" role="dialog" aria-modal="true"><section><header><div><p>PERMISSION GUIDE</p><h2>How access control works</h2><span>Use least-privilege access to protect business data.</span></div><button onClick={close}><X size={17}/></button></header><div className="rbac-guide">{[['View','Open and read records in a module.'],['Create','Add new business records.'],['Edit','Change existing records.'],['Delete','Remove eligible records.'],['Approve','Authorize controlled workflows.'],['Export','Download business information.']].map(([name,text])=><div key={name}><Check size={15}/><div><b>{name}</b><p>{text}</p></div></div>)}</div><footer><button className="primary" onClick={close}>Understood</button></footer></section></div></ViewportPortal>}
const title=(value?:string)=>value?value[0].toUpperCase()+value.slice(1):'Permission'
const roleDescription=(code:string)=>({BUSINESS_OWNER:'Full access to all features',BUSINESS_ADMIN:'Manage users and business settings',MANAGER:'Manage daily operations and staff',ACCOUNTANT:'Manage finances and reports',SALESPERSON:'Handle sales and customers',SALES_EXECUTIVE:'Handle sales and customers',INVENTORY_OFFICER:'Manage inventory and stock',STORE_KEEPER:'Manage inventory and stock',WAITER:'Take orders and serve customers',WAITSTAFF:'Take orders and serve customers',VIEWER:'View-only business access',CASHIER:'Process sales and payments',PROCUREMENT_OFFICER:'Manage purchasing and suppliers',WAREHOUSE_OFFICER:'Control warehouse stock',DELIVERY_DRIVER:'Manage assigned deliveries',KITCHEN_STAFF:'Prepare and update orders'} as Record<string,string>)[code]||'Custom business access'
