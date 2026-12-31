import {useId} from 'react'
import {LockKeyhole,MapPin,ShoppingBag} from 'lucide-react'

// Small illustrations for the public example. No inventories, URLs or customer
// records are fetched or changed while exploring the designs.
export function Pottery({item}) {
  const id=useId()
  const [shade,light,dark]=[
    ['#226493','#8cc8dd','#123957'],
    ['#578971','#adc1a0','#264b3c'],
    ['#bb522e','#fbab66','#76371d'],
  ][item]
  const form=[
    'M23 17 Q53 12 81 17 L79 52 Q78 64 68 66 Q55 69 35 66 Q25 64 25 52Z',
    'M46 8 Q60 6 74 8 L73 20 Q74 26 84 34 Q96 46 82 63 Q76 70 44 67 Q28 64 30 47 Q31 37 41 29 Q47 24 46 19Z',
    'M12 31 Q60 26 108 31 Q102 57 76 61 L75 65 Q60 68 45 65 L44 61 Q19 56 12 31Z',
  ][item]
  return <svg viewBox="0 0 120 80" aria-hidden="true">
    <defs>
      <linearGradient id={id}>
        <stop stopColor={shade}/><stop offset=".23" stopColor={light}/>
        <stop offset=".68" stopColor={shade}/><stop offset="1" stopColor={dark}/>
      </linearGradient>
      <radialGradient id={id+'s'}><stop stopColor="#4b3124" stopOpacity=".32"/><stop offset="1" stopOpacity="0" stopColor="#4b3124"/></radialGradient>
      <clipPath id={id+'clip'}><path d={form}/></clipPath>
    </defs>
    <ellipse cx="65" cy="67" rx="49" ry="7" fill={'url(#'+id+'s)'}/>
    {item===0&&<path d="M78 28 C105 14 112 53 77 54" stroke={shade} strokeWidth="7" fill="none"/>}
    <path d={form} fill={'url(#'+id+')'}/>
    <g clipPath={'url(#'+id+'clip)'} fill="none" stroke="#fff4d4" opacity=".86">
      {item===0&&<>{Array.from({length:10},(_,i)=><path key={i} transform={'translate('+i*7+' 0)'} d="M22 26q-4 10 0 16t0 23" strokeWidth="2.3"/>)}</>}
      {item===1&&<><path d="M28 44q32 7 64 0M28 58q32 7 64 0" strokeWidth="2"/>
        <path d="M28 55q30-17 64 0M28 49q32 17 64 0" strokeWidth="1.8"/></>}
      {item===2&&<path d="M14 41q44 13 92 0M14 45q44 13 92 0" strokeWidth="1.7"/>}
    </g>
    <ellipse cx={[52,60,60][item]} cy={[17,8,31][item]} rx={[29,14,48][item]} ry={[4,2,7][item]} fill={dark} stroke={light} strokeWidth="2"/>
  </svg>
}

export default function ShopWindow({look,translate}) {
  return <div className="gb-window" data-palette={look.theme} data-design={look.design}>
    <div className="gb-address">
      <i/><span><LockKeyhole size={12}/>meera.example</span>
      <small>{translate(['Sample site','नमूना साइट','Sample site'])}</small>
    </div>
    <div className="gb-studio">
      <div>
        <span><MapPin size={13}/>{translate(['Jaipur, India','जयपुर, भारत','Jaipur, India'])}</span>
        <strong>Meera<br/>Ceramics</strong>
        <small>{translate(['Handmade for home','घर के लिए हस्तकला','Ghar ke liye, haath se'])}</small>
      </div>
      <img src="/growth/merchant.webp" fetchPriority="high" width="1100" height="733"
        alt={translate(['A potter packing an order','ऑर्डर पैक करती कारीगर','Order pack karti artist'])}/>
    </div>
    <div className="gb-shelf">
      <div><ShoppingBag size={15}/>{translate(['The collection','हमारा कलेक्शन','Hamara collection'])}</div>
      <ul>
        {[[['Tea mug','चाय का मग','Chai mug'],'649'],[['Bud vase','फूलदान','Phooldaan'],'899'],[['Bowl','कटोरा','Katora'],'549']]
          .map(([name,price],i)=><li key={price}>
            <Pottery item={i}/><div><span>{translate(name)}</span><span>₹{price}</span></div>
          </li>)}
      </ul>
    </div>
  </div>
}
