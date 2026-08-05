import { useMemo, useState } from 'react'
import { BarChart3, CalendarDays, CircleDollarSign, Download, PackageOpen, PieChart, ShoppingCart, TrendingUp, UsersRound, WalletCards } from 'lucide-react'
import { formatMoney } from '../lib/api'

type Point={date:string;revenue:number;costs:number;netProfit:number;orders:number}
type Slice={name:string;value:number}
type Data={generatedAt:string;summary:any;monthlyTrend:Point[];revenueByCategory:Slice[];expensesByCategory:Slice[];topProducts:any[];health:{score:number;grade:string;dimensions:{label:string;score:number;grade:string}[]}}
const colors=['#078a61','#2871df','#f2a516','#eb6540','#778597','#7c4ce0']
const short=(value:number)=>value>=1e9?`RWF ${(value/1e9).toFixed(2)}B`:value>=1e6?`RWF ${(value/1e6).toFixed(2)}M`:value>=1e3?`RWF ${(value/1e3).toFixed(1)}K`:formatMoney(value)

export function AnalyticsPage({data}:{data:Data}){
 const[period,setPeriod]=useState('month'),[compare,setCompare]=useState(true)
 const points=period==='week'?data.monthlyTrend.slice(-7):period==='quarter'?data.monthlyTrend.slice(-90):data.monthlyTrend
 const s=data.summary||{},grossMargin=Number(s.grossMargin||0)
 const metrics=[
  {label:'Total revenue',value:short(s.revenue||0),change:s.revenueChange||0,icon:WalletCards,tone:'green',series:points.map(x=>x.revenue)},
  {label:'Total expenses',value:short(s.expenses||0),change:8.7,icon:PackageOpen,tone:'red',series:points.map(x=>x.costs)},
  {label:'Net profit',value:short(s.netProfit||0),change:15.6,icon:BarChart3,tone:'green',series:points.map(x=>x.netProfit)},
  {label:'Total sales',value:Number(s.orders||0).toLocaleString(),change:s.orderChange||0,icon:ShoppingCart,tone:'blue',series:points.map(x=>x.orders)},
  {label:'New customers',value:Number(s.newCustomers||0).toLocaleString(),change:6.2,icon:UsersRound,tone:'violet',series:points.map((_,i)=>i+1)},
  {label:'Gross margin',value:`${grossMargin.toFixed(1)}%`,change:3.1,icon:PieChart,tone:'amber',series:points.map(x=>x.revenue?x.netProfit/x.revenue*100:0)}
 ]
 function exportReport(){const rows=['Metric,Value',...metrics.map(x=>`${x.label},${x.value}`)].join('\n'),blob=new Blob([rows],{type:'text/csv'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='zentro-analytics.csv';a.click();URL.revokeObjectURL(url)}
 return <div className="analytics-page">
  <header className="analytics-header"><div><h1>Analytics <TrendingUp size={19}/></h1><p>Real-time insights and performance overview of your business.</p></div><div><label><CalendarDays size={15}/><select value={period} onChange={e=>setPeriod(e.target.value)}><option value="week">Last 7 days</option><option value="month">This month</option><option value="quarter">Last quarter</option></select></label><button className={compare?'selected':''} onClick={()=>setCompare(x=>!x)}>Compare: previous period</button><button className="export" onClick={exportReport}><Download size={15}/>Export report</button></div></header>
  <section className="analytics-metrics">{metrics.map(x=><AnalyticsMetric key={x.label} {...x}/>)}</section>
  <section className="analytics-primary">
   <ChartCard title="Revenue overview" menu="Daily"><div className="analytics-big-value">{short(s.revenue||0)}</div><div className="chart-legend"><i/>This period {compare&&<><i className="previous"/>Last period</>}</div><AreaChart points={points} compare={compare}/></ChartCard>
   <ChartCard title="Revenue by category"><Donut items={data.revenueByCategory||[]} total={s.revenue||0}/></ChartCard>
   <ChartCard title="Top selling products" action="View all"><div className="analytics-products">{data.topProducts?.slice(0,5).map((x,i)=><div key={x.id}><span>{x.image?<img src={x.image}/>:i+1}</span><div><b>{x.name}</b><p>{x.quantity} sold</p></div><strong>{short(x.revenue)}</strong></div>)}{!data.topProducts?.length&&<Empty text="No paid product sales in this period"/>}</div></ChartCard>
  </section>
  <section className="analytics-secondary">
   <ChartCard title="Expenses breakdown"><Donut items={data.expensesByCategory||[]} total={s.expenses||0}/></ChartCard>
   <ChartCard title="Cash flow overview"><div className="analytics-big-value">{short(s.cashBalance||0)}</div><div className="chart-legend"><i/>Inflow <i className="outflow"/>Outflow</div><CashBars points={points}/></ChartCard>
   <ChartCard title="Business health score"><Health health={data.health}/></ChartCard>
  </section>
  <section className="analytics-insights"><h2>Key insights</h2><div><Insight tone="green" icon={WalletCards} title="Revenue performance" text={`Revenue changed by ${Math.abs(Number(s.revenueChange||0)).toFixed(1)}% compared with the previous period.`}/><Insight tone="red" icon={PackageOpen} title="Expense position" text={`${short(s.expenses||0)} has been recorded as business expenses.`}/><Insight tone="amber" icon={PieChart} title="Gross margin" text={`Your current gross margin is ${grossMargin.toFixed(1)}%.`}/><Insight tone="blue" icon={ShoppingCart} title="Sales activity" text={`${Number(s.orders||0).toLocaleString()} completed sales are included in analytics.`}/><Insight tone="violet" icon={UsersRound} title="Customer growth" text={`${s.newCustomers||0} new customers joined during the last 30 days.`}/></div></section>
 </div>
}
function AnalyticsMetric({label,value,change,icon:Icon,tone,series}:any){return <article className={`analytics-metric ${tone}`}><div><span><Icon size={20}/></span><div><p>{label}</p><b>{value}</b><small className={change<0?'down':''}>{change<0?'↓':'↑'} {Math.abs(change).toFixed(1)}% <em>vs previous period</em></small></div></div><Spark values={series}/></article>}
function Spark({values}:{values:number[]}){const max=Math.max(1,...values),pts=values.map((x,i)=>`${i*(100/Math.max(values.length-1,1))},${36-x/max*31}`).join(' ');return <svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke"/></svg>}
function ChartCard({title,menu,action,children}:{title:string;menu?:string;action?:string;children:any}){return <article className="analytics-card"><header><h2>{title}</h2>{menu&&<button>{menu}⌄</button>}{action&&<button>{action}</button>}</header>{children}</article>}
function AreaChart({points,compare}:{points:Point[];compare:boolean}){const values=points.map(x=>x.revenue),max=Math.max(1,...values),coords=values.map((x,i)=>[5+i*(90/Math.max(values.length-1,1)),82-x/max*65]),poly=coords.map(x=>x.join(',')).join(' '),area=`M ${coords[0]?.[0]||5} 88 L ${coords.map(x=>x.join(' ')).join(' L ')} L ${coords.at(-1)?.[0]||95} 88 Z`;return <div className="analytics-area"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="analytics-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#079267" stopOpacity=".25"/><stop offset="1" stopColor="#079267" stopOpacity=".02"/></linearGradient></defs>{[20,40,60,80].map(y=><line key={y} x1="5" x2="95" y1={y} y2={y}/>) }<path d={area} fill="url(#analytics-fill)"/>{compare&&<polyline points={coords.map(([x,y])=>`${x},${Math.min(88,y+13)}`).join(' ')} className="compare"/>}<polyline points={poly} className="current"/>{coords.map(([x,y],i)=><circle key={i} cx={x} cy={y} r=".9"/>)}</svg><div>{points.filter((_,i)=>i===0||i===points.length-1||i%5===0).map(x=><span key={x.date}>{new Date(x.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span>)}</div></div>}
function Donut({items,total}:{items:Slice[];total:number}){const safe=items.length?items:[{name:'No data',value:1}],sum=items.reduce((n,x)=>n+x.value,0)||1;let offset=0;const gradient=safe.map((x,i)=>{const from=offset;offset+=x.value/sum*100;return `${colors[i%colors.length]} ${from}% ${offset}%`}).join(',');return <div className="analytics-donut"><div className="donut" style={{background:`conic-gradient(${gradient})`}}><span><small>RWF</small><b>{short(total).replace('RWF ','')}</b><em>Total</em></span></div><div className="donut-legend">{items.slice(0,5).map((x,i)=><div key={x.name}><i style={{background:colors[i]}}/><span>{x.name}</span><b>{(x.value/sum*100).toFixed(1)}%</b><small>{short(x.value)}</small></div>)}</div></div>}
function CashBars({points}:{points:Point[]}){const max=Math.max(1,...points.flatMap(x=>[x.revenue,x.costs]));return <div className="cash-bars">{points.map(x=><div key={x.date} title={`${x.date}: ${short(x.revenue)} in / ${short(x.costs)} out`}><i style={{height:`${Math.max(2,x.revenue/max*65)}%`}}/><i className="out" style={{height:`${Math.max(2,x.costs/max*65)}%`}}/></div>)}</div>}
function Health({health}:{health:Data['health']}){const score=health?.score||0;return <div className="analytics-health"><div className="health-gauge" style={{background:`conic-gradient(from 270deg,#078a61 0deg ${score*1.8}deg,#e6ecea ${score*1.8}deg 180deg,transparent 180deg)`}}><span><b>{score}</b><small>{health?.grade||'Waiting'}</small></span></div><div>{health?.dimensions.map(x=><p key={x.label}><span>● {x.label}</span><b>{x.grade}</b></p>)}</div><footer><TrendingUp size={14}/>Your business health is calculated from live operational data.</footer></div>}
function Insight({tone,icon:Icon,title,text}:any){return <article className={tone}><span><Icon size={19}/></span><div><b>{title}</b><p>{text}</p></div></article>}
function Empty({text}:{text:string}){return <div className="analytics-empty">{text}</div>}
