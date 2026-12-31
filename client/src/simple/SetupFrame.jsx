import {Languages, Sparkles, Store} from 'lucide-react'
import {Wordmark} from '../src/components/BusinessPreview'
import {Theme} from '../src/Site'
import './shop.css'

export default function SetupFrame({t, language, setLanguage, busy, title, subtitle, children}) {
  return <main className="gs-shell" lang={language==='hi'?'hi':'en'}>
    <header>
      <Wordmark/>
      <div className="gs-choices"><label className="gs-language"><Languages size={17}/>
        <select aria-label={t.language} value={language} disabled={busy} onChange={e=>setLanguage(e.target.value)}>
          <option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
        </select>
      </label><Theme/></div>
    </header>
    <div className="gs-panel">
      <aside aria-hidden="true">
        <div className="gs-badge"><Sparkles size={16}/>{t.assistant}</div>
        <img src="/growth/merchant.webp" alt=""/>
        <div className="gs-stamp"><Store size={20}/><div><strong>{title}</strong><small>{subtitle}</small></div></div>
      </aside>
      <section className="gs-content">
        {children}
      </section>
    </div>
  </main>
}
