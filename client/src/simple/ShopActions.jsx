import {Link} from 'react-router-dom'
import {ArrowUpRight, ChartNoAxesCombined, Globe2, MessagesSquare, PackagePlus, ShoppingBag, Sparkles, TrendingUp} from 'lucide-react'
import {businessLink} from '../experienceTools.mjs'
import {labels} from './copy.mjs'
import './shop.css'

export default function ShopActions({language, business, name, canSee, orders}) {
  const t=labels(language)
  const tasks=business?[
    ['website','presence',Globe2],
    ...(orders?[['products','presence',PackagePlus],['orders','presence',ShoppingBag]]:[]),
    ['customers','leads',MessagesSquare],
    ['grow','growth',TrendingUp],
    ['reach','scans',ChartNoAxesCombined],
    ['post','content',PackagePlus],
    ['reviews','reputation',MessagesSquare],
  ].filter(([,page])=>canSee(page)):[['resume','onboarding',Globe2]]
  return <section className="gs-today" lang={language==='hi'?'hi':'en'}>
    <div><Sparkles size={17}/>{t.assistant}</div>
    {name&&<h1>{name}</h1>}<h2>{t.today}</h2>
    <nav aria-label={t.today}>
      {tasks.map(([id,page,Icon])=>{
        const to=business?businessLink(id==='reach'?'reach':page,business,['orders','products'].includes(id)?id:undefined):'/onboarding'
        return <Link key={id} to={to}><Icon size={22}/><strong>{t[id]}</strong><ArrowUpRight size={17}/></Link>
      })}
    </nav>
  </section>
}
