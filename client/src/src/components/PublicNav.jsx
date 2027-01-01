import MenuPreview from '../../landing/MenuPreview'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react'
import { Wordmark } from './BusinessPreview'
import { products, resources, solutions } from './publicPages'

function Panel({name, items, path, demos, audience, language}) {
  const group=name==='Products'&&demos
  const labels=language==='hi'?['बनाएँ','ग्राहकों तक पहुँचें','कारोबार बढ़ाएँ']:
    language==='hinglish'?['Banayein','Customers tak pahunchein','Business badhayein']:['Create','Get discovered','Grow relationships']
  return <div className="gb-panel" id={'menu-'+name}>
    <div className="gb-panel-list">
      {items.flatMap(({path,icon:Icon,name,summary},i)=>[
        group&&i%2===0&&<strong key={'group-'+path} className="gb-nav-group">{labels[i/2]}</strong>,
        <NavLink to={path} key={path}>
          <span><Icon size={20}/></span>
          <div><b>{name}</b><small>{summary}</small></div>
        </NavLink>
      ])}
    </div>
    <Link className="gb-menu-spot" to={path || '/demo'}>
      {demos?<MenuPreview key={audience} {...{name,audience,language}}/>:<img src={name==='Solutions'?'/growth/merchant.webp':'/growth/meadow.webp'} alt=""/>}
      {path?'All '+name.toLowerCase():'Try the demo'}<ArrowUpRight size={17}/>
    </Link>
  </div>
}

export default function PublicNav({content,link,welcome,trial,signed,Theme,previewOnly,demos,audience,language}) {
  const opening=useRef(null)
  const t=options=>options[language==='hi'?1:language==='hinglish'?2:0]
  const firstLanguage=new URLSearchParams(window.location.search).get('lang')
  const lang=['en','hi','hinglish'].includes(firstLanguage)?firstLanguage:language

  const [mobile,setMobile] = useState(false)
  const [active,setActive] = useState('')
  const header = useRef(null)
  const toggle = useRef(null)
  const nav = [
    ...(content.features===false?[]:[
      {name:'Products',items:products,path:'/products'},
      {name:'Solutions',items:solutions,path:'/solutions'},
    ]),
    {name:'Resources',items:resources.filter(item=>content.faq!==false || item.path!=='/faq')},
  ]
  function close() {
    setMobile(false)
    setActive('')
  }
  useEffect(()=>{
    function outside(event) {
      if (!header.current?.contains(event.target)) close()
    }
    function escape(event) {
      if (event.key!=='Escape') return
      if (active) {
        header.current?.querySelector('[aria-controls="menu-'+active+'"]')?.focus()
        setActive('')
      } else if (mobile) {
        toggle.current.focus()
        close()
      }
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
    }
  },[mobile,active])
  return <header ref={header} className="gb-header" onClick={event=>{
    if(event.target.closest('a')) close()
  }} onMouseLeave={()=>{if(!mobile)setActive('')}}>
    <div className="dv-bar">
      <Link to="/" aria-label="Growbhaya home" onMouseEnter={()=>setActive('')}><Wordmark/></Link>
      <nav id="dv-nav" className={mobile?'gb-expanded':''} aria-label="Main">
        {nav.map(item=><div className="gb-trigger" key={item.name}>
          <button aria-expanded={active===item.name} aria-controls={'menu-'+item.name}
            onPointerEnter={e=>{if(e.pointerType==='mouse'&&!mobile)setActive(item.name)}}
            onClick={e=>{
              if (!mobile && e.detail && e.nativeEvent.pointerType==='mouse') setActive(item.name)
              else setActive(active===item.name?'':item.name)
            }}>
            {item.name}<ChevronDown size={15}/>
          </button>
          {active===item.name&&<Panel {...item} {...{demos,audience,language}}/>}
        </div>)}
        {content.pricing!==false&&<NavLink to="/pricing" onMouseEnter={()=>setActive('')}>Pricing</NavLink>}
        {trial&&<Link className="gb-mobile-login" to="/login">Sign in</Link>}
        <Theme showLabel/>
      </nav>
      <div className="gb-actions" onMouseEnter={()=>setActive('')}>
        {trial&&<Link to="/login">Sign in</Link>}
        {welcome&&trial?<><button type="button" className="gb-primary" aria-haspopup="dialog" onClick={()=>opening.current.showModal()}>{t(['Get started','शुरू करें','Shuru karein'])}<ArrowRight size={16}/></button>
          <dialog className="gf-choose" ref={opening} aria-labelledby="gf-choice-title">
           <button type="button" onClick={()=>opening.current.close()} aria-label="Close"><X size={18}/></button>
           <h2 id="gf-choice-title">{t(['What would you like to build?','आप क्या बनाना चाहेंगे?','Aap kya banana chahte hain?'])}</h2>
           <Link to={'/start-store?lang='+lang}>{t(['Online store','ऑनलाइन दुकान','Online store'])}<ArrowRight size={18}/></Link>
           <Link to={'/studio?agent=1&lang='+lang}>{t(['Website','वेबसाइट','Website'])}<ArrowRight size={18}/></Link>
           <Link to={'/?start=web&lang='+lang}>{t(['Grow an existing site','वेबसाइट की ग्रोथ','Website grow karein'])}<ArrowRight size={18}/></Link>
          </dialog></>:<Link className="gb-primary" to={link}>{previewOnly?'Demo':signed?'Dashboard':trial?'Get started':'Sign in'}<ArrowRight size={16}/></Link>}
        <button className="dv-menu" ref={toggle} aria-label={mobile?'Close menu':'Menu'} aria-controls="dv-nav" aria-expanded={mobile}
          onClick={()=>{setActive(''); setMobile(!mobile)}}>
          {mobile?<X/>:<Menu/>}
        </button>
      </div>
    </div>
  </header>
}
