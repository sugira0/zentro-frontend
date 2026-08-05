import { FormEvent, useEffect, useState } from 'react'
import { ArrowRight, BarChart3, Boxes, Building2, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck, Sparkles, TrendingUp, UsersRound } from 'lucide-react'
import App from './App'
import { getJson, sendJson } from './lib/api'

export type Membership={businessId:string;businessName:string;slug:string;roleId:string;role:string;defaultBranchId:string|null;branches:{id:string;name:string;code:string}[]}
export type AuthUser={id:string;email:string;phone:string|null;name:string;scope:'PLATFORM'|'BUSINESS';role:string;businessId:string|null;businessName:string|null;businessTypeCode:string|null;branchId:string|null;roleId:string|null;permissions:string[];enabledModules:string[];memberships:Membership[];emailVerified:boolean;phoneVerified:boolean;mustChangePassword:boolean}

export default function AuthRoot(){
  const [user,setUser]=useState<AuthUser|null>(null),[loading,setLoading]=useState(true)
  const requestedPortal=location.pathname.startsWith('/superadmin')?'superadmin':'business'
  const[authError,setAuthError]=useState('')
  useEffect(()=>{let cancelled=false;(async()=>{try{const current=await getJson<{user:AuthUser|null}>('/api/auth/me');if(cancelled)return;if(current.user){setUser(current.user);return}const restored=await sendJson<{user:AuthUser|null}>('/api/auth/restore','POST');if(!cancelled)setUser(restored.user)}catch{}finally{if(!cancelled)setLoading(false)}})();return()=>{cancelled=true}},[])
  useEffect(()=>{const expired=()=>setUser(null);window.addEventListener('zentro:session-expired',expired);return()=>window.removeEventListener('zentro:session-expired',expired)},[])
  useEffect(()=>{const params=new URLSearchParams(location.search),error=params.get('googleError');if(error){setAuthError(error);params.delete('googleError');history.replaceState({},'',location.pathname+(params.toString()?`?${params}`:''))}},[])
  if(loading)return <div className="grid min-h-screen place-items-center bg-[#001c2d]"><div className="text-center"><div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand/10"><LoaderCircle className="animate-spin text-brand"/></div><p className="text-sm text-muted">Securing your workspaceâ€¦</p></div></div>
  if(!user)return <ZentroLogin portal={requestedPortal} onLogin={setUser} initialError={authError}/>
  if(requestedPortal==='superadmin'&&user.scope!=='PLATFORM')return <ZentroLogin portal="superadmin" onLogin={setUser}/>
  if(requestedPortal==='business'&&user.scope!=='BUSINESS')return <ZentroLogin portal="business" onLogin={setUser}/>
  if(user.scope==='BUSINESS'&&user.mustChangePassword)return <FirstPasswordChange user={user} done={setUser}/>
  return <App user={user} onUserChange={setUser} onLogout={async()=>{await sendJson('/api/auth/logout','POST',{});setUser(null)}}/>
}

function ZentroLogin({portal,onLogin,initialError=''}:{portal:'superadmin'|'business';onLogin:(u:AuthUser)=>void;initialError?:string}){
  const[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(initialError),[resetOpen,setResetOpen]=useState(false)
  const isAdmin=portal==='superadmin'
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('')
    const values=Object.fromEntries(new FormData(event.currentTarget))
    try{
      const result=await sendJson<{user:AuthUser}>('/api/auth/login','POST',{...values,portal})
      history.replaceState({},'',result.user.scope==='PLATFORM'?'/superadmin':'/app')
      onLogin(result.user)
    }catch(reason){setError(reason instanceof Error?reason.message:'Unable to sign in')}finally{setBusy(false)}
  }
  const unavailable=(provider:string)=>setError(`${provider} sign-in is being prepared. Use your assigned Zentro credentials for now.`)
  const continueWithGoogle=()=>{location.href='/api/auth/google/start'}
  return <div className="grid min-h-screen bg-white lg:grid-cols-[1.06fr_.94fr]">
    <section className={`relative hidden min-h-screen overflow-hidden px-14 py-12 text-white lg:flex lg:flex-col xl:px-20 xl:py-16 ${isAdmin?'bg-[#071a1c]':'bg-[#001f19]'}`}>
      <div className="absolute inset-0 opacity-30" style={{backgroundImage:'linear-gradient(rgba(29,155,119,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(29,155,119,.12) 1px,transparent 1px)',backgroundSize:'80px 80px'}}/>
      <div className="absolute -left-32 top-1/3 size-[32rem] rounded-full bg-emerald-600/15 blur-[120px]"/>
      <div className="absolute -bottom-52 right-0 size-[35rem] rounded-full bg-amber-500/10 blur-[130px]"/>
      <div className="relative z-10 zentro-brand-lockup h-[64px] w-[252px]" role="img" aria-label="Zentro Business Management"/>
      <div className="relative z-10 my-auto max-w-[760px]">
        <p className="mb-5 text-sm font-bold uppercase tracking-[.22em] text-[#f4b41a]">{isAdmin?'Zentro Platform Administration':'Zentro Business Management'}</p>
        <h1 className="text-6xl font-bold leading-[1.06] tracking-[-.055em] xl:text-[4.7rem]">{isAdmin?<><span>Control</span><span className="text-[#f4b41a]">.</span> Protect<span className="text-emerald-400">.</span> Scale<span className="text-[#f4b41a]">.</span></>:<>Sell<span className="text-emerald-400">.</span> Manage<span className="text-[#f4b41a]">.</span> Grow<span className="text-emerald-400">.</span></>}</h1>
        <p className="mt-7 max-w-xl text-xl leading-8 text-emerald-50/70">{isAdmin?'Secure command access for managing tenants, subscriptions, platform security and Zentro operations.':'One secure operating system for sales, inventory, finance, teams and every business decision.'}</p>
        <div className="mt-10 flex flex-wrap gap-3 text-sm text-emerald-50/80">
          <span className="rounded-md border border-white/10 bg-white/[.04] px-4 py-2">{isAdmin?'Privileged auditing':'Tenant isolated'}</span>
          <span className="rounded-md border border-white/10 bg-white/[.04] px-4 py-2">{isAdmin?'Controlled tenant access':'Role-based access'}</span>
          <span className="rounded-md border border-white/10 bg-white/[.04] px-4 py-2">{isAdmin?'Platform security':'Built for Rwanda'}</span>
        </div>
      </div>
      <div className="relative z-10 flex items-center justify-between text-sm text-emerald-50/55"><span>© Zentro 2026</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-400"/> Systems operational</span></div>
    </section>
    <section className="flex min-h-screen items-center justify-center bg-[#fbfcfb] px-5 py-12 sm:px-10">
      <div className="w-full max-w-[470px]">
        <div className="mb-10 flex items-center justify-between lg:hidden"><div className="text-2xl font-extrabold tracking-tight text-[#003d31]">ZENTRO</div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">{portal==='superadmin'?'Superadmin':'Business'}</span></div>
        <div className={`mb-5 grid size-12 place-items-center rounded-md ${isAdmin?'bg-amber-100 text-amber-700':'bg-emerald-100 text-emerald-700'}`}>{isAdmin?<ShieldCheck size={24}/>:<Building2 size={24}/>}</div>
        <p className={`text-sm font-bold uppercase tracking-[.18em] ${isAdmin?'text-amber-700':'text-emerald-700'}`}>{isAdmin?'Protected platform access':'Secure business access'}</p>
        <h2 className="mt-3 text-4xl font-extrabold tracking-[-.035em] text-slate-950">{isAdmin?'Superadmin sign in':'Welcome back!'}</h2>
        <p className="mt-2 text-lg text-slate-600">{isAdmin?'Authenticate to manage the Zentro platform':'Sign in to your Zentro account'}</p>
        {isAdmin&&<div className="mt-6 flex gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"><ShieldCheck size={20} className="mt-0.5 shrink-0"/><span>This portal is restricted to authorized platform administrators. Every privileged action is audited.</span></div>}
        <form onSubmit={submit} className="mt-9 space-y-6">
          <label className="block"><span className="mb-2 block text-sm font-bold text-slate-900">Email or phone number</span><input name="identifier" required autoComplete="username" className="h-14 w-full rounded-md border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10" placeholder={portal==='superadmin'?'superadmin@zentro.rw':'Enter your email or phone'}/></label>
          <label className="block"><span className="mb-2 block text-sm font-bold text-slate-900">Password</span><div className="flex h-14 items-center rounded-md border border-slate-300 bg-white transition focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10"><input name="password" type={show?'text':'password'} required autoComplete="current-password" className="h-full min-w-0 flex-1 bg-transparent px-4 text-base text-slate-950 outline-none" placeholder="Enter your password"/><button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'} className="grid h-full w-12 place-items-center text-slate-500 hover:text-emerald-700">{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></label>
          <div className="flex items-center justify-between gap-4"><label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700"><input name="rememberMe" type="checkbox" defaultChecked className="size-4 accent-emerald-700"/>Remember me</label><button type="button" onClick={()=>setResetOpen(true)} className="text-sm font-bold text-emerald-700 hover:text-emerald-900 hover:underline">Forgot password?</button></div>
          {error&&<div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
          <button disabled={busy} className={`flex h-14 w-full items-center justify-center gap-2 rounded-md text-base font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${isAdmin?'bg-[#9a6700] shadow-[0_10px_28px_rgba(154,103,0,.18)] hover:bg-[#7a5200]':'bg-[#0b8f74] shadow-[0_10px_28px_rgba(11,143,116,.18)] hover:bg-[#08775f]'}`}>{busy?<LoaderCircle size={19} className="animate-spin"/>:<>{isAdmin?'Enter Superadmin portal':'Sign in'}<ArrowRight size={18}/></>}</button>
        </form>
        {!isAdmin&&<><div className="my-7 flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-slate-200"/>or continue with<span className="h-px flex-1 bg-slate-200"/></div>
        <div className="grid gap-3">
          <button type="button" onClick={continueWithGoogle} className="flex items-center justify-center gap-3 rounded-md border border-slate-300 bg-white py-3.5 font-bold text-slate-800 transition hover:border-emerald-600 hover:bg-emerald-50"><GoogleMark/>Continue with Google</button>
          <button type="button" onClick={()=>unavailable('Microsoft')} className="flex items-center justify-center gap-3 rounded-md border border-slate-300 bg-white py-3.5 font-bold text-slate-800 transition hover:border-emerald-600 hover:bg-emerald-50"><span className="grid grid-cols-2 gap-px">{['#f35325','#81bc06','#05a6f0','#ffba08'].map(color=><i key={color} className="block size-2" style={{backgroundColor:color}}/>)}</span>Sign in with Microsoft</button>
        </div></>}
        <p className="mt-8 text-center text-sm text-slate-600">{portal==='superadmin'?<>Business user? <a href="/app" className="font-bold text-emerald-700 hover:underline">Open business sign in</a></>:<>Platform administrator? <a href="/superadmin" className="font-bold text-emerald-700 hover:underline">Use protected portal</a></>}</p>
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500"><LockKeyhole size={14}/><span>Encrypted session · Role-based access · Tenant isolated</span></div>
      </div>
    </section>
    {resetOpen&&<ResetPassword close={()=>setResetOpen(false)}/>}
  </div>
}

function GoogleMark(){
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0">
    <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4Z"/>
    <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.37l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.61 0-4.82-1.77-5.61-4.14H3.04v2.62A10 10 0 0 0 12 22Z"/>
    <path fill="#FBBC05" d="M6.39 13.91A6.02 6.02 0 0 1 6.07 12c0-.66.11-1.3.32-1.91V7.47H3.04A10 10 0 0 0 2 12c0 1.61.38 3.13 1.04 4.53l3.35-2.62Z"/>
    <path fill="#EA4335" d="M12 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.88A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.96 5.47l3.35 2.62C7.18 7.72 9.39 5.95 12 5.95Z"/>
  </svg>
}

function FirstPasswordChange({user,done}:{user:AuthUser;done:(user:AuthUser)=>void}){
 const[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const values=Object.fromEntries(new FormData(e.currentTarget));if(values.newPassword!==values.confirmPassword){setError('The new passwords do not match');setBusy(false);return}try{await sendJson('/api/auth/change-password','POST',{currentPassword:values.currentPassword,newPassword:values.newPassword});const result=await getJson<{user:AuthUser}>('/api/auth/me');done(result.user)}catch(e){setError(e instanceof Error?e.message:'Unable to change password')}finally{setBusy(false)}}
 return <div className="grid min-h-screen place-items-center bg-[#001c2d] p-4"><div className="glass w-full max-w-md rounded-[28px] p-7"><div className="mb-6 grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand"><LockKeyhole/></div><p className="text-xs font-bold uppercase tracking-[.18em] text-brand">First sign-in security</p><h1 className="mt-2 text-2xl font-bold">Create your private password</h1><p className="mt-2 text-sm leading-6 text-muted">Welcome, {user.name}. The password allocated by Superadmin is temporary. Replace it before entering {user.businessName||'your business workspace'}.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block"><span className="mb-1.5 block text-xs text-muted">Temporary password</span><input name="currentPassword" type="password" required className="field"/></label><label className="block"><span className="mb-1.5 block text-xs text-muted">New password</span><input name="newPassword" type="password" required minLength={10} className="field"/></label><label className="block"><span className="mb-1.5 block text-xs text-muted">Confirm new password</span><input name="confirmPassword" type="password" required minLength={10} className="field"/></label>{error&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}<button disabled={busy} className="primary flex w-full items-center justify-center gap-2">{busy&&<LoaderCircle size={16} className="animate-spin"/>}<span>Secure account and continue</span></button></form></div></div>
}

function Login({portal,onLogin}:{portal:'superadmin'|'business';onLogin:(u:AuthUser)=>void}){
  const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[resetOpen,setResetOpen]=useState(false)
  async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const values=Object.fromEntries(new FormData(e.currentTarget));try{const result=await sendJson<{user:AuthUser}>('/api/auth/login','POST',{...values,portal});history.replaceState({},'',result.user.scope==='PLATFORM'?'/superadmin':'/app');onLogin(result.user)}catch(e){setError(e instanceof Error?e.message:'Unable to sign in')}finally{setBusy(false)}}
  return <div className="relative min-h-screen overflow-hidden bg-[#001c2d]">
    <div className="pointer-events-none absolute -left-40 -top-48 size-[38rem] rounded-full bg-emerald-500/[.08] blur-[100px]"/><div className="pointer-events-none absolute -bottom-72 right-0 size-[44rem] rounded-full bg-teal-400/[.07] blur-[120px]"/>
    <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
      <div className="zentro-brand-lockup h-[76px] w-[300px]" role="img" aria-label="Zentro Business Management" />
      <div className="hidden items-center gap-3 sm:flex"><div className="flex items-center gap-2 rounded-full border border-line/80 bg-panel/45 px-3 py-2 text-xs text-muted backdrop-blur"><span className="size-2 rounded-full bg-brand shadow-[0_0_12px_#16c784]"/> Systems operational</div><div className="rounded-full border border-brand/20 bg-brand/[.07] px-3 py-2 text-xs font-semibold text-brand">{portal==='superadmin'?'Platform administration':'Business workspace'}</div></div>
    </header>
    <main className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-10 pt-5 sm:px-8 lg:min-h-[calc(100vh-90px)] lg:grid-cols-[1.08fr_.92fr] lg:px-12 lg:pb-16 lg:pt-0">
      <section className="py-4 lg:py-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/[.07] px-3 py-1.5 text-xs font-semibold text-brand"><Sparkles size={14}/> Built for modern African businesses</div>
        <h1 className="max-w-3xl text-[2.65rem] font-bold leading-[1.05] tracking-[-.045em] text-white sm:text-6xl lg:text-[4.5rem]">Operate every part of your business <span className="bg-gradient-to-r from-brand to-emerald-300 bg-clip-text text-transparent">with clarity.</span></h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-[#9bb8ae] sm:text-lg">Inventory, sales, suppliers, teams and reportingâ€”connected in one secure platform that adapts to your industry.</p>
        <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">{[['15+','Business modules'],['10','Industry templates'],['24/7','Live operations']].map(([value,label])=><div key={label} className="rounded-2xl border border-line/70 bg-panel/35 p-4 backdrop-blur"><div className="text-xl font-bold text-white">{value}</div><div className="mt-1 text-xs text-muted">{label}</div></div>)}</div>
        <ProductPreview/>
      </section>
      <section className="mx-auto w-full max-w-[520px] lg:justify-self-end">
        <div className="relative overflow-hidden rounded-[28px] border border-[#22624f]/65 bg-[#062b22]/90 p-1.5 shadow-[0_35px_90px_rgba(0,0,0,.42)] backdrop-blur-xl">
          <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/70 to-transparent"/>
          <div className="rounded-[23px] border border-white/[.035] bg-gradient-to-b from-white/[.025] to-transparent p-5 sm:p-8">
            <div className="mb-7 flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-brand">Secure access</p><h2 className="mt-2 text-3xl font-bold tracking-tight">Welcome back</h2><p className="mt-2 text-sm text-muted">Choose your portal and enter assigned credentials.</p></div><div className="hidden size-12 place-items-center rounded-2xl border border-line bg-black/15 text-brand sm:grid">{portal==='superadmin'?<ShieldCheck/>:<Building2/>}</div></div>
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-line/60 bg-black/10 px-3.5 py-3"><div className={`grid size-9 shrink-0 place-items-center rounded-lg ${portal==='superadmin'?'bg-amber-500/10 text-amber-300':'bg-brand/10 text-brand'}`}>{portal==='superadmin'?<ShieldCheck size={17}/>:<UsersRound size={17}/>}</div><p className="text-xs leading-5 text-muted">{portal==='superadmin'?'Restricted to authorized Zentro platform administrators.':'For business owners, managers and assigned operational staff.'}</p></div>
            <form onSubmit={submit} className="space-y-4">
              <label className="block"><span className="mb-2 block text-xs font-semibold text-[#bdd0c9]">Email or phone number</span><div className="group flex items-center rounded-xl border border-line bg-[#031f19]/75 px-4 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/[.06]"><UsersRound size={17} className="text-muted group-focus-within:text-brand"/><input name="identifier" required autoComplete="username" className="w-full bg-transparent px-3 py-3.5 text-sm outline-none placeholder:text-[#57776c]" placeholder={portal==='superadmin'?'superadmin@invictus.rw':'Email or +250 phone'}/></div></label>
              <label className="block"><div className="mb-2 flex justify-between"><span className="text-xs font-semibold text-[#bdd0c9]">Password</span><button type="button" onClick={()=>setResetOpen(true)} className="text-[11px] font-semibold text-brand hover:text-emerald-300">Forgot password?</button></div><div className="group flex items-center rounded-xl border border-line bg-[#031f19]/75 px-4 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/[.06]"><LockKeyhole size={17} className="text-muted group-focus-within:text-brand"/><input name="password" type={show?'text':'password'} required autoComplete="current-password" className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"/><button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'} className="rounded-lg p-1 text-muted hover:text-white">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
              {error&&<div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/[.08] p-3.5 text-sm text-red-300">{error}</div>}
              <button disabled={busy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00b77b] via-[#00a574] to-[#f5b400] py-3.5 font-bold text-white shadow-lg shadow-brand/10 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{busy?<LoaderCircle size={18} className="animate-spin"/>:<>{portal==='superadmin'?'Enter Superadmin':'Enter workspace'}<ArrowRight size={18} className="transition-transform group-hover:translate-x-1"/></>}</button>
            </form>
            <div className="mt-6 flex items-center justify-center gap-2 border-t border-line/60 pt-5 text-[11px] text-muted"><LockKeyhole size={13}/><span>Encrypted session Â· Role-based access Â· Tenant isolated</span></div>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted">{portal==='superadmin'?'Business team member? Ask your organization for its business portal link.':'Platform administration uses a separate protected address.'}</p>
      </section>
    </main>{resetOpen&&<ResetPassword close={()=>setResetOpen(false)}/>} 
  </div>
}

function ResetPassword({close}:{close:()=>void}){const[step,setStep]=useState<1|2|3>(1),[token,setToken]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);async function request(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');try{const data=Object.fromEntries(new FormData(e.currentTarget));const result=await sendJson<{developmentToken?:string}>('/api/auth/password-reset/request','POST',data);setToken(result.developmentToken||'');setStep(2)}catch(e){setError(e instanceof Error?e.message:'Unable to request reset')}finally{setBusy(false)}}async function confirm(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const data=Object.fromEntries(new FormData(e.currentTarget));try{await sendJson('/api/auth/password-reset/confirm','POST',data);setStep(3)}catch(e){setError(e instanceof Error?e.message:'Unable to reset password')}finally{setBusy(false)}}return <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"><div className="glass w-full max-w-md rounded-2xl p-6"><div className="mb-5 flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-brand">Account recovery</p><h2 className="mt-1 text-xl font-bold">{step===1?'Reset your password':step===2?'Create a new password':'Password updated'}</h2></div><button onClick={close} className="rounded-lg border border-line px-3 py-1.5 text-muted">Ã—</button></div>{step===1&&<form onSubmit={request} className="space-y-4"><p className="text-sm text-muted">Enter the email or phone number connected to your account.</p><input name="identifier" required placeholder="Email or phone" className="w-full rounded-xl border border-line bg-black/10 px-4 py-3 outline-none focus:border-brand"/><button disabled={busy} className="w-full rounded-xl bg-brand py-3 font-bold text-[#003326]">{busy?'Sendingâ€¦':'Send reset instructions'}</button></form>}{step===2&&<form onSubmit={confirm} className="space-y-4"><p className="text-sm text-muted">Enter the reset token sent to your verified contact and choose a password of at least 10 characters.</p><input name="token" defaultValue={token} required placeholder="Reset token" className="w-full rounded-xl border border-line bg-black/10 px-4 py-3 outline-none focus:border-brand"/><input name="newPassword" type="password" minLength={10} required placeholder="New password" className="w-full rounded-xl border border-line bg-black/10 px-4 py-3 outline-none focus:border-brand"/><button disabled={busy} className="w-full rounded-xl bg-brand py-3 font-bold text-[#003326]">{busy?'Updatingâ€¦':'Update password'}</button></form>}{step===3&&<div><p className="text-sm text-muted">Your password has been updated. All previous devices have been signed out.</p><button onClick={close} className="mt-5 w-full rounded-xl bg-brand py-3 font-bold text-[#003326]">Return to sign in</button></div>}{error&&<p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}</div></div>}

function ProductPreview(){return <div className="relative mt-8 hidden max-w-2xl overflow-hidden rounded-2xl border border-line/70 bg-[#062b22]/65 p-4 shadow-2xl backdrop-blur sm:block"><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><span className="size-2 rounded-full bg-red-400/80"/><span className="size-2 rounded-full bg-amber-400/80"/><span className="size-2 rounded-full bg-brand/80"/></div><span className="text-[10px] uppercase tracking-wider text-muted">Live business overview</span></div><div className="grid grid-cols-3 gap-3"><Mini icon={TrendingUp} label="Revenue" value="RWF 24.6M" color="text-brand"/><Mini icon={Boxes} label="Stock items" value="1,245" color="text-sky-400"/><Mini icon={BarChart3} label="Movements" value="156" color="text-amber-300"/></div><div className="mt-3 flex h-20 items-end gap-2 rounded-xl border border-line/50 bg-black/10 px-4 pb-3 pt-5">{[35,52,43,66,58,78,70,88,72,94,85,100].map((h,i)=><div key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-emerald-700/45 to-brand/80" style={{height:`${h}%`}}/>)}</div></div>}
function Mini({icon:Icon,label,value,color}:{icon:typeof TrendingUp;label:string;value:string;color:string}){return <div className="rounded-xl border border-line/50 bg-black/10 p-3"><div className="flex items-center justify-between"><span className="text-[10px] text-muted">{label}</span><Icon size={14} className={color}/></div><div className="mt-2 text-sm font-bold">{value}</div></div>}
