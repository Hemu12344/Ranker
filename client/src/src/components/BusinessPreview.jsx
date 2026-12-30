import { useId, useState } from 'react'
import {
  ArrowUpRight, CalendarDays, ChevronDown, CircleDollarSign, Globe2,
  LayoutDashboard, LayoutTemplate, Megaphone, MousePointerClick,
  Search, ShoppingBag, UsersRound,
} from 'lucide-react'

export function Wordmark() {
  return <span className="gb-wordmark">
    <svg width="35" height="32" viewBox="0 0 35 32" aria-hidden="true">
      <path fill="#1f5eff" d="M1 20a8 8 0 0 1 8-8h2v17H8a7 7 0 0 1-7-7Z"/>
      <path fill="#1f5eff" d="M13 12a8 8 0 0 1 8-8h2v17a8 8 0 0 1-8 8h-2Z"/>
      <path fill="#1f5eff" d="M25 7a6 6 0 0 1 6-6h3v11a8 8 0 0 1-8 8h-1Z"/>
    </svg>Growbhaya
  </span>
}

const sections = {
  Overview: {icon: LayoutDashboard},
  Store: {
    icon: ShoppingBag, headings:['Product', 'Stock', 'Price'],
    rows:[['Blue stoneware mug', '24 units', '₹649'], ['Ceramic planter','12 units','₹899'], ['Breakfast bowl','18 units','₹549'], ['Tea set','6 sets','₹1,499']],
  },
  Website: {
    icon: LayoutTemplate, headings:['Page', 'Visits', 'Enquiries'],
    rows:[['Home','3,124', '48'],['Shop','2,461','36'],['Workshops','1,270','21'],['Our studio','684','12']],
  },
  Leads: {
    icon: UsersRound, headings:['Enquiry','Source','Stage'],
    rows:[['Wedding favours','Website','New'],['Coffee mugs','WhatsApp','Contacted'],['Ceramics class','Website','New'],['Custom dinner set','Store','Won']],
  },
  Search: {
    icon: Search, headings:['Search phrase','Google','Bing'],
    rows:[['pottery shop jaipur','#3','#5'],['blue pottery mugs','#6','#4'],['ceramics workshop jaipur','#4','#2'],['buy ceramic planters','#8','#9']],
  },
  'AI visibility': {
    icon: Globe2, headings:['Topic', 'Mentions', 'Share of answers'],
    rows:[['Handmade ceramics','12 / 20','60%'],['Jaipur pottery','16 / 20','80%'],['Gifting ideas','4 / 20','20%'],['Summer workshops','7 / 20','35%']],
  },
  Marketing: {
    icon: Megaphone, headings:['Campaign', 'Enquiries', 'Sales'],
    rows:[['New summer collection', '24','12'],['Open studio day','36','19'],['Festive gifting','19','8'],['Sunday pop-up','11','6']],
  },
}

const metrics = [
  {label:'Total sales', icon:CircleDollarSign, color:'#2666ff', trend:[2,4,3,9,6,8,12,9,11,16,15,19]},
  {label:'Orders', icon:ShoppingBag, color:'#00a883', trend:[2,6,4,10,7,11,10,15,13,17,15,21]},
  {label:'New leads', icon:UsersRound, color:'#9355e9', trend:[2,4,3,8,5,12,9,14,13,18,14,21]},
  {label:'Website visits', icon:MousePointerClick, color:'#f28b27', trend:[3,6,4,8,7,9,14,12,17,16,20,22]},
]
const periods = {
  'Last 30 days': {
    values:['₹2,48,650','386','154','8,420'], gains:['24.8','18.2','12.5','32.4'],
    graph:[7,10,8,15,13,19,16,25,20,18,23,29,26,34,27,30,32,39,34,36,41,47],
  },
  'Last 7 days': {
    values:['₹68,420','98','36','1,960'], gains:['12.4','7.7','20','4.9'],
    graph:[8,22,19,32,21,40,44],
  },
}

function Trend({values, color, large=false}) {
  const id = useId()
  const width = large ? 510 : 106
  const height = large ? 155 : 38
  const step = width / (values.length - 1)
  const points = values.map(value => height - (height - 4) * value / Math.max(...values))
  const curve = points.map((y,i) => {
    if (!i) return 'M0 '+y
    const mid = (i-.5)*step
    return 'C'+mid+' '+points[i-1]+' '+mid+' '+y+' '+i*step+' '+y
  }).join(' ')
  return <svg viewBox={'0 0 '+width+' '+height} preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={color} stopOpacity=".24"/><stop offset="1" stopColor={color} stopOpacity="0"/>
    </linearGradient></defs>
    <path d={curve+'V'+height+'H0Z'} fill={'url(#'+id+')'}/>
    <path d={curve} fill="none" stroke={color} strokeLinecap="round" strokeWidth={large?3:2} vectorEffect="non-scaling-stroke"/>
  </svg>
}

function Overview({period}) {
  const {values, gains, graph} = periods[period]
  return <>
    <div className="gb-metrics">
      {metrics.map(({label, icon:Icon, color, trend},i) =>
        <div className="gb-metric" key={label}>
          <div><Icon color={color} size={17}/>{label}</div>
          <strong>{values[i]}</strong>
          <span><ArrowUpRight size={13}/>{gains[i]}%</span>
          <Trend values={graph.length===7 ? trend.slice(-7) : trend} color={color}/>
        </div>
      )}
    </div>
    <div className="gb-graphs">
      <div className="gb-sales"><b>Sales overview</b>
        <Trend values={graph} color="#2666ff" large/>
        <div><span>{graph.length===7?'7':'30'} days ago</span><span>Today</span></div>
      </div>
      <div className="gb-sources"><b>Traffic sources</b>
        {['Google','Direct','WhatsApp','AI search'].map((name,i)=>{
          const share = (graph.length===7?[38,31,19,12]:[42,28,18,12])[i]
          return <div key={name}>{name}<span><i style={{width:share+'%',background:metrics[i].color}}/></span>{share}%</div>
        })}
      </div>
    </div>
  </>
}

export default function BusinessPreview({initial='Overview', compact=false}) {
  const [active,setActive] = useState(initial)
  const [period,setPeriod] = useState('Last 30 days')
  const {headings,rows} = sections[active]
  return <section className={'gb-preview'+(compact?' gb-compact':'')} aria-label="Interactive business preview">
    <div className="gb-preview-body">
      {!compact && <div className="gb-side">
        <Wordmark/>
        <div>{Object.entries(sections).map(([name,{icon:Icon}])=>
          <button key={name} aria-pressed={active===name} onClick={()=>setActive(name)}>
            <Icon size={17}/>{name}
          </button>
        )}</div>
      </div>}
      <div className="gb-board">
        <div className="gb-board-title">
          <strong>{active==='Overview'?'Business overview':active}</strong>
          {rows ? <small>Sample data</small> : <label>
            <CalendarDays size={15}/>{period}<ChevronDown size={14}/>
            <select aria-label="Overview period" value={period} onChange={e=>setPeriod(e.target.value)}>
              {Object.keys(periods).map(name=><option key={name}>{name}</option>)}
            </select>
          </label>}
        </div>
        {rows ? <table>
          <thead><tr>{headings.map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(row=><tr key={row[0]}>{row.map(cell=><td key={cell}>{cell}</td>)}</tr>)}</tbody>
        </table> : <Overview period={period}/>}
        {!compact && <p>Jaipur Clay Studio · Sample {rows?'workspace':'data · Changes vs. previous period'}</p>}
      </div>
    </div>
  </section>
}
