import type { LucideIcon } from 'lucide-react'

export function MetricCard({ label, value, detail, icon: Icon, tone = 'green' }: { label: string; value: string; detail: string; icon: LucideIcon; tone?: 'green' | 'amber' | 'red' | 'blue' }) {
  const tones = { green: 'bg-emerald-500/12 text-emerald-400', amber: 'bg-amber-500/12 text-amber-400', red: 'bg-red-500/12 text-red-400', blue: 'bg-sky-500/12 text-sky-400' }
  return <article className="glass rounded-2xl p-4 sm:p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{value}</p></div><div className={`grid size-11 place-items-center rounded-xl ${tones[tone]}`}><Icon size={22}/></div></div><p className="mt-3 text-xs text-muted">{detail}</p></article>
}
